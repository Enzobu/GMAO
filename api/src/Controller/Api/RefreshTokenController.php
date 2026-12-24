<?php

namespace App\Controller\Api;

use App\Exception\InvalidRefreshTokenException;
use App\Service\RefreshTokenManager;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Public endpoints (no firewall): the caller may only hold an expired access
 * token, and the refresh token is the credential.
 */
#[Route('/api')]
final class RefreshTokenController extends AbstractController
{
    public function __construct(
        private readonly RefreshTokenManager $refreshTokens,
        private readonly JWTTokenManagerInterface $jwtManager,
        private readonly RateLimiterFactory $refreshLimiter,
    ) {}

    #[Route('/token/refresh', name: 'api_token_refresh', methods: ['POST'])]
    public function refresh(Request $request): JsonResponse
    {
        $this->throttle($request);

        try {
            [$user, $refreshToken] = $this->refreshTokens->rotate($this->readRefreshToken($request));
        } catch (InvalidRefreshTokenException) {
            return $this->json(['code' => 401, 'message' => 'Invalid refresh token.'], Response::HTTP_UNAUTHORIZED);
        }

        return $this->json([
            'token' => $this->jwtManager->create($user),
            'refresh_token' => $refreshToken,
        ]);
    }

    #[Route('/logout', name: 'api_logout', methods: ['POST'])]
    public function logout(Request $request): Response
    {
        $this->throttle($request);
        $this->refreshTokens->revoke($this->readRefreshToken($request));

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    private function throttle(Request $request): void
    {
        $limit = $this->refreshLimiter->create($request->getClientIp() ?? 'unknown')->consume();

        if (!$limit->isAccepted()) {
            $retryAfter = max(1, $limit->getRetryAfter()->getTimestamp() - time());

            throw new TooManyRequestsHttpException($retryAfter, 'Too many requests.');
        }
    }

    private function readRefreshToken(Request $request): string
    {
        $payload = json_decode($request->getContent(), true);

        if (!is_array($payload)) {
            throw new BadRequestHttpException('Invalid JSON payload');
        }

        $token = $payload['refresh_token'] ?? null;

        if (!is_string($token) || '' === trim($token)) {
            throw new UnprocessableEntityHttpException('Le refresh token est obligatoire.');
        }

        return $token;
    }
}

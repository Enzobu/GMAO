<?php

namespace App\Tests\Unit\Controller\Api;

use App\Controller\Api\RefreshTokenController;
use App\Entity\User;
use App\Exception\InvalidRefreshTokenException;
use App\Service\RefreshTokenManager;
use App\Tests\Unit\Controller\ControllerTestContainer;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\RateLimiter\Storage\InMemoryStorage;

final class RefreshTokenControllerTest extends TestCase
{
    public function testRefreshReturnsNewAccessAndRefreshTokens(): void
    {
        $user = new User();
        $manager = $this->createMock(RefreshTokenManager::class);
        $manager->expects(self::once())->method('rotate')->with('old-token')->willReturn([$user, 'new-refresh']);
        $jwt = $this->createMock(JWTTokenManagerInterface::class);
        $jwt->expects(self::once())->method('create')->with($user)->willReturn('new-access');

        $response = $this->controller($manager, $jwt)->refresh($this->request(['refresh_token' => 'old-token']));

        self::assertSame(200, $response->getStatusCode());
        self::assertSame(
            ['token' => 'new-access', 'refresh_token' => 'new-refresh'],
            json_decode((string) $response->getContent(), true),
        );
    }

    public function testRefreshAnswers401WhenTheTokenIsInvalid(): void
    {
        $manager = $this->createMock(RefreshTokenManager::class);
        $manager->method('rotate')->willThrowException(new InvalidRefreshTokenException());
        $jwt = $this->createMock(JWTTokenManagerInterface::class);
        $jwt->expects(self::never())->method('create');

        $response = $this->controller($manager, $jwt)->refresh($this->request(['refresh_token' => 'used']));

        self::assertSame(401, $response->getStatusCode());
        self::assertStringNotContainsString('used', (string) $response->getContent());
    }

    /** @param array<mixed> $body */
    #[DataProvider('invalidBodies')]
    public function testRefreshRejectsAMissingToken(array $body): void
    {
        $manager = $this->createMock(RefreshTokenManager::class);
        $manager->expects(self::never())->method('rotate');

        $this->assertHttpExceptionStatus(422, fn () => $this->controller($manager)->refresh($this->request($body)));
    }

    /** @return iterable<string, array{array<mixed>}> */
    public static function invalidBodies(): iterable
    {
        yield 'missing' => [[]];
        yield 'empty' => [['refresh_token' => '  ']];
        yield 'not a string' => [['refresh_token' => ['x']]];
    }

    public function testRefreshRejectsInvalidJson(): void
    {
        $this->assertHttpExceptionStatus(400, fn () => $this->controller()->refresh(new Request(content: '{bad')));
    }

    public function testRefreshIsRateLimited(): void
    {
        $manager = $this->createMock(RefreshTokenManager::class);
        $manager->method('rotate')->willThrowException(new InvalidRefreshTokenException());
        $controller = $this->controller($manager, null, 2);

        $controller->refresh($this->request(['refresh_token' => 'a']));
        $controller->refresh($this->request(['refresh_token' => 'a']));

        $this->assertHttpExceptionStatus(429, fn () => $controller->refresh($this->request(['refresh_token' => 'a'])));
    }

    public function testLogoutRevokesTheSessionAndReturns204(): void
    {
        $manager = $this->createMock(RefreshTokenManager::class);
        $manager->expects(self::once())->method('revoke')->with('some-token');

        $response = $this->controller($manager)->logout($this->request(['refresh_token' => 'some-token']));

        self::assertSame(204, $response->getStatusCode());
        self::assertSame('', (string) $response->getContent());
    }

    public function testLogoutRejectsAMissingToken(): void
    {
        $this->assertHttpExceptionStatus(422, fn () => $this->controller()->logout($this->request([])));
    }

    /** @param array<mixed> $body */
    private function request(array $body): Request
    {
        return new Request(server: ['REMOTE_ADDR' => '10.0.0.1'], content: json_encode($body));
    }

    private function controller(
        ?RefreshTokenManager $manager = null,
        ?JWTTokenManagerInterface $jwt = null,
        int $limit = 100,
    ): RefreshTokenController {
        $controller = new RefreshTokenController(
            $manager ?? $this->createMock(RefreshTokenManager::class),
            $jwt ?? $this->createMock(JWTTokenManagerInterface::class),
            new RateLimiterFactory(
                ['id' => 'refresh', 'policy' => 'fixed_window', 'limit' => $limit, 'interval' => '1 minute'],
                new InMemoryStorage(),
            ),
        );
        $controller->setContainer(new ControllerTestContainer([]));

        return $controller;
    }

    private function assertHttpExceptionStatus(int $statusCode, callable $callback): void
    {
        try {
            $callback();
        } catch (HttpExceptionInterface $exception) {
            self::assertSame($statusCode, $exception->getStatusCode());

            return;
        }

        self::fail(sprintf('Expected HTTP exception with status %d.', $statusCode));
    }
}

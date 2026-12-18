<?php

namespace App\EventListener;

use App\Entity\User;
use App\Service\RefreshTokenManager;
use Lexik\Bundle\JWTAuthenticationBundle\Event\AuthenticationSuccessEvent;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;

/** Adds the refresh token to the login response, next to the access token. */
#[AsEventListener(event: 'lexik_jwt_authentication.on_authentication_success')]
final class AddRefreshTokenOnLogin
{
    public function __construct(private readonly RefreshTokenManager $refreshTokens) {}

    public function __invoke(AuthenticationSuccessEvent $event): void
    {
        $user = $event->getUser();

        if (!$user instanceof User) {
            return;
        }

        $data = $event->getData();
        $data['refresh_token'] = $this->refreshTokens->issue($user);
        $event->setData($data);
    }
}

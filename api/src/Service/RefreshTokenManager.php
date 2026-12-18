<?php

namespace App\Service;

use App\Entity\RefreshToken;
use App\Entity\User;
use App\Exception\InvalidRefreshTokenException;
use App\Repository\RefreshTokenRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Issues, rotates and revokes refresh tokens.
 *
 * Rotation: every refresh consumes the token and returns a new one. A token that
 * is presented a second time is either stolen or replayed, so the whole family
 * (every token born from the same login) is revoked and the session is cut.
 */
class RefreshTokenManager
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly RefreshTokenRepository $repository,
        private readonly ClockInterface $clock,
        #[Autowire('%refresh_token_ttl%')]
        private readonly int $ttl,
    ) {}

    /** Starts a new session (login): returns the plain token, never stored. */
    public function issue(User $user): string
    {
        $this->repository->deleteExpired($this->now());

        return $this->create($user, bin2hex(random_bytes(16)));
    }

    /**
     * Consumes a refresh token.
     *
     * @return array{0: User, 1: string} the user and the replacement token
     *
     * @throws InvalidRefreshTokenException
     */
    public function rotate(string $plainToken): array
    {
        $now = $this->now();
        $token = $this->repository->findOneByHash($this->hash($plainToken));

        if (null === $token || null !== $token->getRevokedAt() || $token->isExpired($now)) {
            throw new InvalidRefreshTokenException();
        }

        // Already used (or lost a concurrent race): replay, cut the whole session.
        if (null !== $token->getUsedAt() || !$this->repository->markUsed($token, $now)) {
            $this->repository->revokeFamily($token->getFamilyId(), $now);

            throw new InvalidRefreshTokenException();
        }

        $user = $token->getUser();

        if ($user->isDeleted()) {
            $this->repository->revokeFamily($token->getFamilyId(), $now);

            throw new InvalidRefreshTokenException();
        }

        return [$user, $this->create($user, $token->getFamilyId())];
    }

    /** Logout: revokes the whole session the token belongs to. Unknown tokens are ignored. */
    public function revoke(string $plainToken): void
    {
        $token = $this->repository->findOneByHash($this->hash($plainToken));

        if (null !== $token) {
            $this->repository->revokeFamily($token->getFamilyId(), $this->now());
        }
    }

    public function revokeAllForUser(User $user): void
    {
        $this->repository->revokeAllForUser($user, $this->now());
    }

    private function create(User $user, string $familyId): string
    {
        $plainToken = bin2hex(random_bytes(32));
        $now = $this->now();

        $this->entityManager->persist(new RefreshToken(
            $user,
            $this->hash($plainToken),
            $familyId,
            $now->modify(sprintf('+%d seconds', $this->ttl)),
        ));
        $this->entityManager->flush();

        return $plainToken;
    }

    private function hash(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }

    private function now(): \DateTimeImmutable
    {
        return \DateTimeImmutable::createFromInterface($this->clock->now());
    }
}

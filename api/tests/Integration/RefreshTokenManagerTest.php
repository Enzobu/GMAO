<?php

namespace App\Tests\Integration;

use App\Entity\RefreshToken;
use App\Entity\User;
use App\Exception\InvalidRefreshTokenException;
use App\Service\RefreshTokenManager;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

final class RefreshTokenManagerTest extends KernelTestCase
{
    private EntityManagerInterface $em;
    private RefreshTokenManager $manager;
    private User $user;

    protected function setUp(): void
    {
        self::bootKernel();

        $this->em = self::getContainer()->get('doctrine')->getManager();
        $this->manager = self::getContainer()->get(RefreshTokenManager::class);
        $this->user = (new User())
            ->setEmail('refresh-'.bin2hex(random_bytes(6)).'@example.com')
            ->setFirstname('Refresh')
            ->setLastname('Test')
            ->setPassword('x');
        $this->em->persist($this->user);
        $this->em->flush();
    }

    protected function tearDown(): void
    {
        // Deleting the user cascades to its refresh tokens.
        $this->em->clear();
        $user = $this->em->find(User::class, $this->user->getId());

        if ($user instanceof User) {
            $this->em->remove($user);
            $this->em->flush();
        }

        parent::tearDown();
    }

    public function testStoresOnlyTheHashOfTheToken(): void
    {
        $plain = $this->manager->issue($this->user);

        $stored = $this->em->getRepository(RefreshToken::class)->findOneBy(['user' => $this->user]);

        self::assertNotNull($stored);
        self::assertNotSame($plain, $stored->getTokenHash());
        self::assertSame(hash('sha256', $plain), $stored->getTokenHash());
        self::assertGreaterThan(new \DateTimeImmutable('+29 days'), $stored->getExpiresAt());
    }

    public function testRotateReturnsTheUserAndAReplacementToken(): void
    {
        $first = $this->manager->issue($this->user);

        [$user, $second] = $this->manager->rotate($first);

        self::assertSame($this->user->getId(), $user->getId());
        self::assertNotSame($first, $second);

        // The replacement works too, and can be rotated again.
        [, $third] = $this->manager->rotate($second);
        self::assertNotSame($second, $third);
    }

    public function testReusingAConsumedTokenIsRefusedAndCutsTheSession(): void
    {
        $first = $this->manager->issue($this->user);
        [, $second] = $this->manager->rotate($first);

        $this->expectRefused(fn () => $this->manager->rotate($first));

        // The replacement issued before the replay is revoked too.
        $this->expectRefused(fn () => $this->manager->rotate($second));
    }

    public function testAnotherSessionOfTheSameUserSurvivesAReplay(): void
    {
        $phone = $this->manager->issue($this->user);
        $laptop = $this->manager->issue($this->user);
        $this->manager->rotate($phone);

        $this->expectRefused(fn () => $this->manager->rotate($phone));

        [, $next] = $this->manager->rotate($laptop);
        self::assertNotSame('', $next);
    }

    public function testUnknownAndExpiredTokensAreRefused(): void
    {
        $this->expectRefused(fn () => $this->manager->rotate('does-not-exist'));

        $plain = $this->manager->issue($this->user);
        $this->em->createQuery('UPDATE '.RefreshToken::class.' t SET t.expiresAt = :past WHERE t.user = :user')
            ->setParameter('past', new \DateTimeImmutable('-1 minute'), 'datetime_immutable')
            ->setParameter('user', $this->user)
            ->execute();
        // The managed entity still holds the old expiry: reload it like a new request would.
        $this->em->clear();

        $this->expectRefused(fn () => $this->manager->rotate($plain));
    }

    public function testRevokeCutsTheWholeSession(): void
    {
        $first = $this->manager->issue($this->user);
        [, $second] = $this->manager->rotate($first);

        $this->manager->revoke($second);

        $this->expectRefused(fn () => $this->manager->rotate($second));
        // Revoking an unknown token is silent.
        $this->manager->revoke('does-not-exist');
    }

    public function testRevokeAllForUserCutsEverySession(): void
    {
        $phone = $this->manager->issue($this->user);
        $laptop = $this->manager->issue($this->user);

        $this->manager->revokeAllForUser($this->user);

        $this->expectRefused(fn () => $this->manager->rotate($phone));
        $this->expectRefused(fn () => $this->manager->rotate($laptop));
    }

    public function testADeletedUserCannotRefresh(): void
    {
        $plain = $this->manager->issue($this->user);
        $this->user->setIsDeleted(true);
        $this->em->flush();

        $this->expectRefused(fn () => $this->manager->rotate($plain));
    }

    private function expectRefused(callable $callback): void
    {
        try {
            $callback();
        } catch (InvalidRefreshTokenException) {
            self::addToAssertionCount(1);

            return;
        }

        self::fail('Expected the refresh token to be refused.');
    }
}

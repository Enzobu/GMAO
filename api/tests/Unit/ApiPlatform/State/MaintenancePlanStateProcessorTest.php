<?php

namespace App\Tests\Unit\ApiPlatform\State;

use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\ApiPlatform\State\MaintenancePlanStateProcessor;
use App\Entity\MaintenancePlan;
use App\Entity\MaintenanceType;
use App\Entity\User;
use App\Entity\Vehicle;
use App\Repository\MaintenancePlanRepository;
use App\Service\MaintenancePlanManager;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\TestCase;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class MaintenancePlanStateProcessorTest extends TestCase
{
    public function testReturnsNullForUnsupportedData(): void
    {
        self::assertNull($this->processor()->process(new \stdClass(), new Post()));
    }

    public function testOwnerCreatesAPlanInitialisedFromHistory(): void
    {
        $owner = new User();
        $plan = $this->plan($owner);

        $manager = $this->createMock(MaintenancePlanManager::class);
        $manager->expects(self::once())->method('initializeFromHistory')->with($plan);

        $em = $this->entityManager();
        $em->expects(self::once())->method('persist')->with($plan);
        $em->expects(self::once())->method('flush');

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->method('findActiveByVehicleAndType')->willReturn(null);

        $result = $this->processor($em, $this->security(false, $owner), $plans, $manager)->process($plan, new Post());

        self::assertSame($plan, $result);
    }

    public function testAdminCanCreateAPlanOnAnyVehicle(): void
    {
        $plan = $this->plan(new User());

        $em = $this->entityManager();
        $em->expects(self::once())->method('persist')->with($plan);

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->method('findActiveByVehicleAndType')->willReturn(null);

        $result = $this->processor($em, $this->security(true), $plans)->process($plan, new Post());

        self::assertSame($plan, $result);
    }

    public function testNonOwnerIsDenied(): void
    {
        $em = $this->entityManager();
        $em->expects(self::never())->method('persist');
        $em->expects(self::never())->method('flush');

        $this->expectException(AccessDeniedHttpException::class);

        $this->processor($em, $this->security(false, new User()))->process($this->plan(new User()), new Post());
    }

    public function testAnonymousUserIsDenied(): void
    {
        $this->expectException(AccessDeniedHttpException::class);

        $this->processor(null, $this->security(false, null))->process($this->plan(new User()), new Post());
    }

    public function testCreationIsRefusedWhenAPlanAlreadyExistsForTheSameType(): void
    {
        $owner = new User();
        $plan = $this->plan($owner);

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->method('findActiveByVehicleAndType')->willReturn(new MaintenancePlan());

        $em = $this->entityManager();
        $em->expects(self::never())->method('persist');

        $this->expectException(ConflictHttpException::class);

        $this->processor($em, $this->security(false, $owner), $plans)->process($plan, new Post());
    }

    public function testCreationIsRefusedForADeletedVehicle(): void
    {
        $owner = new User();
        $plan = $this->plan($owner);
        $plan->getVehicle()?->setIsDeleted(true);

        $this->expectException(BadRequestHttpException::class);

        $this->processor(null, $this->security(false, $owner))->process($plan, new Post());
    }

    public function testCreationIsRefusedForADeletedType(): void
    {
        $owner = new User();
        $plan = $this->plan($owner);
        $plan->getMaintenanceType()?->setIsDeleted(true);

        $this->expectException(BadRequestHttpException::class);

        $this->processor(null, $this->security(false, $owner))->process($plan, new Post());
    }

    public function testCreationIsRefusedWithoutType(): void
    {
        $owner = new User();
        $plan = $this->plan($owner)->setMaintenanceType(null);

        $this->expectException(BadRequestHttpException::class);

        $this->processor(null, $this->security(true))->process($plan, new Post());
    }

    public function testPatchFlushesWithoutPersistingOrCheckingUniqueness(): void
    {
        $owner = new User();
        $plan = $this->plan($owner);

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->expects(self::never())->method('findActiveByVehicleAndType');

        $em = $this->entityManager();
        $em->expects(self::never())->method('persist');
        $em->expects(self::once())->method('flush');

        $result = $this->processor($em, $this->security(false, $owner), $plans)->process($plan, new Patch());

        self::assertSame($plan, $result);
    }

    public function testDeleteSoftDeletesThePlan(): void
    {
        $owner = new User();
        $plan = $this->plan($owner);

        $em = $this->entityManager();
        $em->expects(self::never())->method('persist');
        $em->expects(self::once())->method('flush');

        $result = $this->processor($em, $this->security(false, $owner))->process($plan, new Delete());

        self::assertNull($result);
        self::assertTrue($plan->isDeleted());
    }

    public function testNonOwnerCannotDelete(): void
    {
        $plan = $this->plan(new User());

        $this->expectException(AccessDeniedHttpException::class);

        $this->processor(null, $this->security(false, new User()))->process($plan, new Delete());

        self::assertFalse($plan->isDeleted());
    }

    private function plan(User $owner): MaintenancePlan
    {
        return (new MaintenancePlan())
            ->setVehicle((new Vehicle())->setUser($owner))
            ->setMaintenanceType(new MaintenanceType())
            ->setIntervalMonths(12);
    }

    private function security(bool $isAdmin, ?User $user = null): Security
    {
        $security = $this->createMock(Security::class);
        $security->method('isGranted')->with('ROLE_ADMIN')->willReturn($isAdmin);
        $security->method('getUser')->willReturn($user);

        return $security;
    }

    private function entityManager(): EntityManagerInterface
    {
        $em = $this->createMock(EntityManagerInterface::class);
        $em->method('wrapInTransaction')->willReturnCallback(static fn (callable $callback) => $callback());

        return $em;
    }

    private function processor(
        ?EntityManagerInterface $em = null,
        ?Security $security = null,
        ?MaintenancePlanRepository $plans = null,
        ?MaintenancePlanManager $manager = null,
    ): MaintenancePlanStateProcessor {
        return new MaintenancePlanStateProcessor(
            $em ?? $this->entityManager(),
            $security ?? $this->security(true),
            $plans ?? $this->createMock(MaintenancePlanRepository::class),
            $manager ?? $this->createMock(MaintenancePlanManager::class),
        );
    }
}

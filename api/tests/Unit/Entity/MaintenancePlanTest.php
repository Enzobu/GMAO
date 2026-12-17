<?php

namespace App\Tests\Unit\Entity;

use App\Entity\MaintenancePlan;
use App\Entity\MaintenanceType;
use App\Entity\Vehicle;
use App\Enum\MaintenancePlanStatusEnum;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Validator\Context\ExecutionContextInterface;
use Symfony\Component\Validator\Violation\ConstraintViolationBuilderInterface;

final class MaintenancePlanTest extends TestCase
{
    private const TODAY = '2026-06-15';

    public function testAccessorsAndSoftDeleteFlag(): void
    {
        $vehicle = new Vehicle();
        $type = new MaintenanceType();
        $doneAt = new \DateTimeImmutable('2026-01-10');

        $plan = (new MaintenancePlan())
            ->setVehicle($vehicle)
            ->setMaintenanceType($type)
            ->setIntervalMileage(10000)
            ->setIntervalMonths(12)
            ->setLastDoneAt($doneAt)
            ->setLastDoneMileage(50000)
            ->setIsDeleted(true);

        self::assertNull($plan->getId());
        self::assertSame($vehicle, $plan->getVehicle());
        self::assertSame($type, $plan->getMaintenanceType());
        self::assertSame(10000, $plan->getIntervalMileage());
        self::assertSame(12, $plan->getIntervalMonths());
        self::assertSame($doneAt, $plan->getLastDoneAt());
        self::assertSame(50000, $plan->getLastDoneMileage());
        self::assertTrue($plan->isDeleted());
    }

    public function testNextDueValuesAreDerivedFromLastRealisationAndIntervals(): void
    {
        $plan = (new MaintenancePlan())
            ->setIntervalMileage(10000)
            ->setIntervalMonths(24)
            ->setLastDoneAt(new \DateTimeImmutable('2025-03-20'))
            ->setLastDoneMileage(48000);

        self::assertSame('2027-03-20', $plan->getNextDueAt()?->format('Y-m-d'));
        self::assertSame(58000, $plan->getNextDueMileage());
    }

    public function testNextDueValuesAreNullWithoutReferenceOrInterval(): void
    {
        $withoutReference = (new MaintenancePlan())->setIntervalMileage(10000)->setIntervalMonths(12);
        $withoutInterval = (new MaintenancePlan())
            ->setLastDoneAt(new \DateTimeImmutable('2025-03-20'))
            ->setLastDoneMileage(48000);

        self::assertNull($withoutReference->getNextDueAt());
        self::assertNull($withoutReference->getNextDueMileage());
        self::assertNull($withoutInterval->getNextDueAt());
        self::assertNull($withoutInterval->getNextDueMileage());
    }

    /**
     * @return iterable<string, array{0: MaintenancePlanStatusEnum, 1: ?int, 2: ?int, 3: ?string, 4: ?int, 5: ?int}>
     */
    public static function statusProvider(): iterable
    {
        // [expected, intervalMileage, intervalMonths, lastDoneAt, lastDoneMileage, currentMileage]
        yield 'no reference' => [MaintenancePlanStatusEnum::Unknown, 10000, 12, null, null, 60000];
        yield 'date far away' => [MaintenancePlanStatusEnum::Ok, null, 12, '2026-03-01', null, null];
        yield 'date within 30 days' => [MaintenancePlanStatusEnum::DueSoon, null, 12, '2025-07-10', null, null];
        yield 'date exactly today' => [MaintenancePlanStatusEnum::DueSoon, null, 12, '2025-06-15', null, null];
        yield 'date in the past' => [MaintenancePlanStatusEnum::Overdue, null, 12, '2025-06-14', null, null];
        yield 'mileage far away' => [MaintenancePlanStatusEnum::Ok, 10000, null, '2026-01-01', 50000, 55000];
        yield 'mileage within 1000 km' => [MaintenancePlanStatusEnum::DueSoon, 10000, null, '2026-01-01', 50000, 59000];
        yield 'mileage exactly reached' => [MaintenancePlanStatusEnum::DueSoon, 10000, null, '2026-01-01', 50000, 60000];
        yield 'mileage exceeded' => [MaintenancePlanStatusEnum::Overdue, 10000, null, '2026-01-01', 50000, 60001];
        yield 'mileage unknown on vehicle' => [MaintenancePlanStatusEnum::Ok, 10000, null, '2026-01-01', 50000, null];
        yield 'date ok but mileage exceeded' => [MaintenancePlanStatusEnum::Overdue, 10000, 24, '2026-01-01', 50000, 70000];
        yield 'mileage ok but date exceeded' => [MaintenancePlanStatusEnum::Overdue, 10000, 3, '2026-01-01', 50000, 51000];
    }

    #[DataProvider('statusProvider')]
    public function testComputeStatus(
        MaintenancePlanStatusEnum $expected,
        ?int $intervalMileage,
        ?int $intervalMonths,
        ?string $lastDoneAt,
        ?int $lastDoneMileage,
        ?int $currentMileage,
    ): void {
        $plan = (new MaintenancePlan())
            ->setVehicle((new Vehicle())->setLastMileage($currentMileage))
            ->setIntervalMileage($intervalMileage)
            ->setIntervalMonths($intervalMonths)
            ->setLastDoneAt($lastDoneAt === null ? null : new \DateTimeImmutable($lastDoneAt))
            ->setLastDoneMileage($lastDoneMileage);

        self::assertSame($expected, $plan->computeStatus(new \DateTimeImmutable(self::TODAY)));
    }

    public function testGetStatusUsesTheCurrentDay(): void
    {
        $plan = (new MaintenancePlan())
            ->setIntervalMonths(1)
            ->setLastDoneAt(new \DateTimeImmutable('2000-01-01'));

        self::assertSame(MaintenancePlanStatusEnum::Overdue, $plan->getStatus());
    }

    public function testValidationRequiresAtLeastOneInterval(): void
    {
        $builder = $this->createMock(ConstraintViolationBuilderInterface::class);
        $builder->expects(self::once())->method('atPath')->with('intervalMileage')->willReturnSelf();
        $builder->expects(self::once())->method('addViolation');

        $context = $this->createMock(ExecutionContextInterface::class);
        $context->expects(self::once())->method('buildViolation')->willReturn($builder);

        (new MaintenancePlan())->validateIntervals($context);
    }

    public function testValidationAcceptsSingleInterval(): void
    {
        $context = $this->createMock(ExecutionContextInterface::class);
        $context->expects(self::never())->method('buildViolation');

        (new MaintenancePlan())->setIntervalMonths(12)->validateIntervals($context);
        (new MaintenancePlan())->setIntervalMileage(10000)->validateIntervals($context);
    }

    public function testLifecycleCallbacksMaintainTimestamps(): void
    {
        $plan = new MaintenancePlan();

        $plan->onPrePersist();
        $createdAt = $plan->getCreatedAt();
        $plan->onPreUpdate();

        self::assertNotNull($createdAt);
        self::assertSame($createdAt, $plan->getCreatedAt());
        self::assertNotNull($plan->getUpdatedAt());
    }
}

<?php

namespace App\Tests\Unit\Service;

use App\Entity\Maintenance;
use App\Entity\MaintenancePlan;
use App\Entity\MaintenanceType;
use App\Entity\Vehicle;
use App\Enum\MaintenanceStatusEnum;
use App\Repository\MaintenancePlanRepository;
use App\Repository\MaintenanceRepository;
use App\Service\MaintenancePlanManager;
use PHPUnit\Framework\TestCase;

final class MaintenancePlanManagerTest extends TestCase
{
    public function testCompletedMaintenanceUpdatesThePlanAndCopiesNextDueValues(): void
    {
        $vehicle = new Vehicle();
        $type = new MaintenanceType();
        $plan = (new MaintenancePlan())
            ->setIntervalMileage(10000)
            ->setIntervalMonths(12)
            ->setLastDoneAt(new \DateTimeImmutable('2025-01-10'))
            ->setLastDoneMileage(40000);
        $maintenance = $this->completed($vehicle, $type, '2026-02-03 14:30:00', 52000);

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->expects(self::once())->method('findActiveByVehicleAndType')->with($vehicle, $type)->willReturn($plan);

        $changed = $this->manager($plans)->syncFromMaintenance($maintenance);

        self::assertTrue($changed);
        self::assertSame('2026-02-03 00:00:00', $plan->getLastDoneAt()?->format('Y-m-d H:i:s'));
        self::assertSame(52000, $plan->getLastDoneMileage());
        self::assertSame('2027-02-03', $maintenance->getNextDueAt()?->format('Y-m-d'));
        self::assertSame(62000, $maintenance->getNextDueMileage());
    }

    public function testOlderMaintenanceNeverMakesThePlanGoBackwards(): void
    {
        $vehicle = new Vehicle();
        $type = new MaintenanceType();
        $plan = (new MaintenancePlan())
            ->setIntervalMonths(12)
            ->setLastDoneAt(new \DateTimeImmutable('2026-05-01'))
            ->setLastDoneMileage(60000);
        $maintenance = $this->completed($vehicle, $type, '2025-05-01 10:00:00', 45000);

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->method('findActiveByVehicleAndType')->willReturn($plan);

        self::assertFalse($this->manager($plans)->syncFromMaintenance($maintenance));
        self::assertSame('2026-05-01', $plan->getLastDoneAt()?->format('Y-m-d'));
        self::assertSame(60000, $plan->getLastDoneMileage());
        self::assertNull($maintenance->getNextDueAt());
    }

    public function testSameDayMaintenanceStillUpdatesThePlan(): void
    {
        $vehicle = new Vehicle();
        $type = new MaintenanceType();
        $plan = (new MaintenancePlan())
            ->setIntervalMileage(5000)
            ->setLastDoneAt(new \DateTimeImmutable('2026-05-01'))
            ->setLastDoneMileage(60000);
        $maintenance = $this->completed($vehicle, $type, '2026-05-01 18:00:00', 60100);

        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->method('findActiveByVehicleAndType')->willReturn($plan);

        self::assertTrue($this->manager($plans)->syncFromMaintenance($maintenance));
        self::assertSame(60100, $plan->getLastDoneMileage());
    }

    public function testMaintenanceWithoutPlanIsIgnored(): void
    {
        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->method('findActiveByVehicleAndType')->willReturn(null);

        $maintenance = $this->completed(new Vehicle(), new MaintenanceType(), '2026-02-03 10:00:00', 1000);

        self::assertFalse($this->manager($plans)->syncFromMaintenance($maintenance));
        self::assertNull($maintenance->getNextDueMileage());
    }

    public function testMaintenanceThatIsNotCompletedNeverLooksUpAPlan(): void
    {
        $plans = $this->createMock(MaintenancePlanRepository::class);
        $plans->expects(self::never())->method('findActiveByVehicleAndType');
        $manager = $this->manager($plans);

        $inProgress = $this->completed(new Vehicle(), new MaintenanceType(), '2026-02-03 10:00:00', 1000)
            ->setStatus(MaintenanceStatusEnum::InProgress);
        $withoutDate = $this->completed(new Vehicle(), new MaintenanceType(), '2026-02-03 10:00:00', 1000)
            ->setFinishedAt(null);
        $withoutVehicle = $this->completed(new Vehicle(), new MaintenanceType(), '2026-02-03 10:00:00', 1000)
            ->setVehicle(null);
        $withoutType = $this->completed(new Vehicle(), new MaintenanceType(), '2026-02-03 10:00:00', 1000)
            ->setMaintenanceType(null);

        self::assertFalse($manager->syncFromMaintenance($inProgress));
        self::assertFalse($manager->syncFromMaintenance($withoutDate));
        self::assertFalse($manager->syncFromMaintenance($withoutVehicle));
        self::assertFalse($manager->syncFromMaintenance($withoutType));
    }

    public function testNewPlanIsInitialisedFromTheLatestCompletedMaintenance(): void
    {
        $vehicle = new Vehicle();
        $type = new MaintenanceType();
        $latest = $this->completed($vehicle, $type, '2026-03-04 09:00:00', 48000);
        $plan = (new MaintenancePlan())->setVehicle($vehicle)->setMaintenanceType($type);

        $maintenances = $this->createMock(MaintenanceRepository::class);
        $maintenances->expects(self::once())->method('findLatestCompletedByVehicleAndType')->with($vehicle, $type)->willReturn($latest);

        $this->manager(null, $maintenances)->initializeFromHistory($plan);

        self::assertSame('2026-03-04', $plan->getLastDoneAt()?->format('Y-m-d'));
        self::assertSame(48000, $plan->getLastDoneMileage());
    }

    public function testInitialisationKeepsTheReferenceProvidedByTheUser(): void
    {
        $vehicle = new Vehicle();
        $type = new MaintenanceType();
        $plan = (new MaintenancePlan())
            ->setVehicle($vehicle)
            ->setMaintenanceType($type)
            ->setLastDoneMileage(30000);

        $maintenances = $this->createMock(MaintenanceRepository::class);
        $maintenances->expects(self::never())->method('findLatestCompletedByVehicleAndType');

        $this->manager(null, $maintenances)->initializeFromHistory($plan);

        self::assertNull($plan->getLastDoneAt());
        self::assertSame(30000, $plan->getLastDoneMileage());
    }

    public function testInitialisationWithoutHistoryLeavesThePlanEmpty(): void
    {
        $plan = (new MaintenancePlan())->setVehicle(new Vehicle())->setMaintenanceType(new MaintenanceType());

        $maintenances = $this->createMock(MaintenanceRepository::class);
        $maintenances->method('findLatestCompletedByVehicleAndType')->willReturn(null);

        $this->manager(null, $maintenances)->initializeFromHistory($plan);

        self::assertNull($plan->getLastDoneAt());
        self::assertNull($plan->getLastDoneMileage());
    }

    public function testInitialisationIgnoresPlansWithoutVehicleOrType(): void
    {
        $maintenances = $this->createMock(MaintenanceRepository::class);
        $maintenances->expects(self::never())->method('findLatestCompletedByVehicleAndType');
        $manager = $this->manager(null, $maintenances);

        $manager->initializeFromHistory(new MaintenancePlan());
        $manager->initializeFromHistory((new MaintenancePlan())->setVehicle(new Vehicle()));

        $this->addToAssertionCount(1);
    }

    private function completed(Vehicle $vehicle, MaintenanceType $type, string $finishedAt, int $mileage): Maintenance
    {
        return (new Maintenance())
            ->setVehicle($vehicle)
            ->setMaintenanceType($type)
            ->setStatus(MaintenanceStatusEnum::Completed)
            ->setFinishedAt(new \DateTimeImmutable($finishedAt))
            ->setMileage($mileage);
    }

    private function manager(
        ?MaintenancePlanRepository $plans = null,
        ?MaintenanceRepository $maintenances = null,
    ): MaintenancePlanManager {
        return new MaintenancePlanManager(
            $plans ?? $this->createMock(MaintenancePlanRepository::class),
            $maintenances ?? $this->createMock(MaintenanceRepository::class),
        );
    }
}

<?php

namespace App\Tests\Unit\Repository;

use App\Entity\MaintenancePlan;
use App\Enum\VehicleStatusEnum;
use App\Repository\MaintenancePlanRepository;

final class MaintenancePlanRepositoryTest extends RepositoryTestCase
{
    public function testFindsOnlyActivePlansOfActiveVehiclesForReminders(): void
    {
        $plans = [new MaintenancePlan()];
        [$queryBuilder, , $calls] = $this->createRecordingQueryBuilder($plans);
        $repository = $this->instantiateRepositoryWithQueryBuilder(
            MaintenancePlanRepository::class,
            MaintenancePlan::class,
            $queryBuilder,
        );

        self::assertSame($plans, $repository->findActiveForReminders());
        $this->assertRecordedCall($calls, 'join', ['p.vehicle', 'v']);
        $this->assertRecordedCall($calls, 'join', ['v.user', 'u']);
        $this->assertRecordedCall($calls, 'join', ['p.maintenanceType', 'mt']);
        $this->assertRecordedCall($calls, 'andWhere', ['p.isDeleted = :notDeleted']);
        $this->assertRecordedCall($calls, 'andWhere', ['v.isDeleted = :notDeleted']);
        $this->assertRecordedCall($calls, 'andWhere', ['u.isDeleted = :notDeleted']);
        $this->assertRecordedCall($calls, 'andWhere', ['mt.isDeleted = :notDeleted']);
        $this->assertRecordedCall($calls, 'andWhere', ['v.status = :active']);
        $this->assertRecordedCall($calls, 'setParameter', ['notDeleted', false]);
        $this->assertRecordedCall($calls, 'setParameter', ['active', VehicleStatusEnum::Active->value]);
    }
}

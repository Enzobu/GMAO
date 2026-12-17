<?php

namespace App\Repository;

use App\Entity\MaintenancePlan;
use App\Entity\MaintenanceType;
use App\Entity\Vehicle;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<MaintenancePlan>
 */
class MaintenancePlanRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, MaintenancePlan::class);
    }

    public function findActiveByVehicleAndType(Vehicle $vehicle, MaintenanceType $type): ?MaintenancePlan
    {
        return $this->findOneBy([
            'vehicle' => $vehicle,
            'maintenanceType' => $type,
            'isDeleted' => false,
        ]);
    }
}

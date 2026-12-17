<?php

namespace App\Repository;

use App\Entity\MaintenancePlan;
use App\Entity\MaintenanceType;
use App\Entity\Vehicle;
use App\Enum\VehicleStatusEnum;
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

    /**
     * Active plans of active vehicles owned by active users, i.e. the only ones
     * worth a reminder.
     *
     * @return list<MaintenancePlan>
     */
    public function findActiveForReminders(): array
    {
        return $this->createQueryBuilder('p')
            ->join('p.vehicle', 'v')
            ->addSelect('v')
            ->join('v.user', 'u')
            ->addSelect('u')
            ->join('p.maintenanceType', 'mt')
            ->addSelect('mt')
            ->andWhere('p.isDeleted = :notDeleted')
            ->andWhere('v.isDeleted = :notDeleted')
            ->andWhere('u.isDeleted = :notDeleted')
            ->andWhere('mt.isDeleted = :notDeleted')
            ->andWhere('v.status = :active')
            ->setParameter('notDeleted', false)
            ->setParameter('active', VehicleStatusEnum::Active->value)
            ->orderBy('p.id', 'ASC')
            ->getQuery()
            ->getResult();
    }
}

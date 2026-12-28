<?php

namespace App\Service;

use App\Entity\Maintenance;
use App\Entity\MaintenancePlan;
use App\Entity\User;
use App\Entity\Vehicle;
use App\Entity\VehicleInspection;
use App\Entity\VehicleInsurance;
use App\Enum\MaintenancePlanStatusEnum;
use App\Enum\MaintenanceStatusEnum;
use App\Enum\VehicleStatusEnum;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\QueryBuilder;
use Symfony\Component\Security\Core\Authorization\AuthorizationCheckerInterface;

final readonly class DashboardService
{
    private const VEHICLE_NOT_DELETED_CONDITION = 'v.isDeleted = false';
    private const ACTIVE_VEHICLE_STATUS_CONDITION = 'v.status = :status';
    private const MAINTENANCE_NOT_DELETED_CONDITION = 'm.isDeleted = false';
    private const UNKNOWN_VEHICLE_LABEL = 'Véhicule inconnu';
    private const NEXT_DAY_MODIFIER = '+1 day';
    // The list is sorted by date, so late items come first: a low cap used to hide
    // everything that is only due soon as soon as a few items were overdue.
    private const UPCOMING_LIMIT = 20;
    private const LATEST_INSPECTION_CONDITION = 'NOT EXISTS (
        SELECT 1 FROM %s newerInspection
        WHERE newerInspection.vehicle = vi.vehicle
        AND newerInspection.isDeleted = false
        AND (
            newerInspection.inspectionDate > vi.inspectionDate
            OR (
                vi.inspectionDate IS NULL
                AND newerInspection.inspectionDate IS NOT NULL
            )
            OR (
                newerInspection.inspectionDate = vi.inspectionDate
                AND newerInspection.id > vi.id
            )
            OR (
                newerInspection.inspectionDate IS NULL
                AND vi.inspectionDate IS NULL
                AND newerInspection.id > vi.id
            )
        )
    )';

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private AuthorizationCheckerInterface $authorizationChecker,
    ) {}

    /** @return array<string, mixed> */
    public function dashboardFor(User $user, int $maintenanceHistoryYear): array
    {
        $now = new \DateTimeImmutable('today');
        $next30Days = $now->modify('+30 days');
        $last30Days = $now->modify('-30 days');

        $upcoming = [
            ...$this->getUpcomingMaintenances($user, $now, $next30Days),
            ...$this->getUpcomingInsurances($user, $now, $next30Days),
            ...$this->getUpcomingInspections($user, $now, $next30Days),
            ...$this->getUpcomingMaintenancePlans($user, $now),
        ];

        usort($upcoming, static fn (array $first, array $second): int => [$first['date'], $first['priority']] <=> [$second['date'], $second['priority']]);

        $recentActivity = [
            ...$this->getRecentMaintenances($user, $last30Days, $now),
            ...$this->getRecentInsurances($user, $last30Days, $now),
            ...$this->getRecentInspections($user, $last30Days, $now),
        ];

        usort($recentActivity, static fn (array $first, array $second): int => $second['date'] <=> $first['date']);

        return [
            'stats' => [
                'vehicles' => $this->countVehicles($user),
                'maintenances' => $this->countMaintenances($user),
                'maintenanceHealth' => $this->getMaintenanceHealth($user, $now),
                'alerts' => count($upcoming),
            ],
            'maintenanceHistoryYear' => $maintenanceHistoryYear,
            'maintenanceHistory' => $this->getMaintenanceHistory(
                $user,
                $maintenanceHistoryYear,
            ),
            'upcoming' => array_slice($upcoming, 0, self::UPCOMING_LIMIT),
            'recentActivity' => array_slice($recentActivity, 0, 8),
        ];
    }

    private function countVehicles(User $user): int
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('COUNT(v.id)')
            ->from(Vehicle::class, 'v')
            ->andWhere(self::VEHICLE_NOT_DELETED_CONDITION)
            ->andWhere(self::ACTIVE_VEHICLE_STATUS_CONDITION)
            ->setParameter('status', VehicleStatusEnum::Active);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return (int) $qb->getQuery()->getSingleScalarResult();
    }

    private function countMaintenances(User $user): int
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('COUNT(m.id)')
            ->from(Maintenance::class, 'm')
            ->join('m.vehicle', 'v')
            ->andWhere(self::MAINTENANCE_NOT_DELETED_CONDITION);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return (int) $qb->getQuery()->getSingleScalarResult();
    }

    /**
     * @return array{percentage:int,upToDateVehicles:int,totalVehicles:int}
     */
    private function getMaintenanceHealth(User $user, \DateTimeImmutable $now): array
    {
        $vehiclesQb = $this->entityManager->createQueryBuilder()
            ->select('v')
            ->from(Vehicle::class, 'v')
            ->andWhere(self::VEHICLE_NOT_DELETED_CONDITION)
            ->andWhere(self::ACTIVE_VEHICLE_STATUS_CONDITION)
            ->setParameter('status', VehicleStatusEnum::Active);

        $this->restrictVehicleToCurrentUser($vehiclesQb, 'v', $user);

        $vehicles = $vehiclesQb->getQuery()->getResult();
        $totalVehicles = count($vehicles);

        if ($totalVehicles === 0) {
            return [
                'percentage' => 100,
                'upToDateVehicles' => 0,
                'totalVehicles' => 0,
            ];
        }

        $overdueVehicleIdsQb = $this->entityManager->createQueryBuilder()
            ->select('DISTINCT v.id')
            ->from(Maintenance::class, 'm')
            ->join('m.vehicle', 'v')
            ->andWhere(self::MAINTENANCE_NOT_DELETED_CONDITION)
            ->andWhere(self::VEHICLE_NOT_DELETED_CONDITION)
            ->andWhere(self::ACTIVE_VEHICLE_STATUS_CONDITION)
            ->andWhere(sprintf('(
                m.status IN (:openStatuses) AND m.plannedAt IS NOT NULL AND m.plannedAt < :today
            ) OR (
                m.status = :completedStatus AND m.nextDueAt IS NOT NULL AND m.nextDueAt < :today
                AND NOT EXISTS (
                    SELECT 1 FROM %s coveringPlan
                    WHERE coveringPlan.vehicle = m.vehicle
                    AND coveringPlan.maintenanceType = m.maintenanceType
                    AND coveringPlan.isDeleted = false
                )
            )', MaintenancePlan::class))
            ->setParameter('status', VehicleStatusEnum::Active)
            ->setParameter('openStatuses', [MaintenanceStatusEnum::ToDo->value, MaintenanceStatusEnum::InProgress->value])
            ->setParameter('completedStatus', MaintenanceStatusEnum::Completed->value)
            ->setParameter('today', $now);

        $this->restrictVehicleToCurrentUser($overdueVehicleIdsQb, 'v', $user);

        // Plans own the due dates of the maintenance types they cover, so a stale
        // "next due" copied on an old intervention no longer flags the vehicle.
        $overdueVehicleIds = array_unique([
            ...$overdueVehicleIdsQb->getQuery()->getSingleColumnResult(),
            ...$this->getVehicleIdsWithOverduePlans($user, $now),
        ]);

        $overdueVehicles = count($overdueVehicleIds);
        $upToDateVehicles = max(0, $totalVehicles - $overdueVehicles);

        return [
            'percentage' => (int) round(($upToDateVehicles / $totalVehicles) * 100),
            'upToDateVehicles' => $upToDateVehicles,
            'totalVehicles' => $totalVehicles,
        ];
    }

    /**
     * @return list<int>
     */
    private function getVehicleIdsWithOverduePlans(User $user, \DateTimeImmutable $now): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('p', 'v')
            ->from(MaintenancePlan::class, 'p')
            ->join('p.vehicle', 'v')
            ->andWhere('p.isDeleted = false')
            ->andWhere(self::VEHICLE_NOT_DELETED_CONDITION)
            ->andWhere(self::ACTIVE_VEHICLE_STATUS_CONDITION)
            ->setParameter('status', VehicleStatusEnum::Active);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        $vehicleIds = [];

        foreach ($qb->getQuery()->getResult() as $plan) {
            if ($plan instanceof MaintenancePlan && $plan->computeStatus($now) === MaintenancePlanStatusEnum::Overdue) {
                $vehicleIds[] = (int) $plan->getVehicle()?->getId();
            }
        }

        return $vehicleIds;
    }

    /**
     * @return array<int, array{month:string,count:int}>
     */
    private function getMaintenanceHistory(User $user, int $year): array
    {
        $start = new \DateTimeImmutable(sprintf('%d-01-01', $year));
        $end = $start->modify('+1 year');

        $qb = $this->entityManager->createQueryBuilder()
            ->select('m.finishedAt')
            ->from(Maintenance::class, 'm')
            ->join('m.vehicle', 'v')
            ->andWhere(self::MAINTENANCE_NOT_DELETED_CONDITION)
            ->andWhere('m.finishedAt IS NOT NULL')
            ->andWhere('m.finishedAt >= :start')
            ->andWhere('m.finishedAt < :end')
            ->setParameter('start', $start)
            ->setParameter('end', $end);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        $counts = [];

        foreach ($qb->getQuery()->getResult() as $row) {
            $date = $row['finishedAt'] ?? null;

            if ($date instanceof \DateTimeInterface) {
                $key = $date->format('Y-m');
                $counts[$key] = ($counts[$key] ?? 0) + 1;
            }
        }

        $history = [];
        $formatter = new \IntlDateFormatter('fr_FR', \IntlDateFormatter::NONE, \IntlDateFormatter::NONE, null, null, 'MMM');

        for ($index = 0; $index < 12; $index++) {
            $month = $start->modify(sprintf('+%d months', $index));
            $key = $month->format('Y-m');
            $label = ucfirst((string) $formatter->format($month));

            $history[] = [
                'month' => rtrim($label, '.'),
                'count' => $counts[$key] ?? 0,
            ];
        }

        return $history;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getUpcomingMaintenances(User $user, \DateTimeImmutable $now, \DateTimeImmutable $next30Days): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('m', 'v', 'mt')
            ->from(Maintenance::class, 'm')
            ->join('m.vehicle', 'v')
            ->join('m.maintenanceType', 'mt')
            ->andWhere(self::MAINTENANCE_NOT_DELETED_CONDITION)
            ->andWhere('m.plannedAt IS NOT NULL')
            ->andWhere('m.plannedAt <= :next30Days')
            ->andWhere('m.status IN (:statuses)')
            ->setParameter('next30Days', $next30Days)
            ->setParameter('statuses', [MaintenanceStatusEnum::ToDo->value, MaintenanceStatusEnum::InProgress->value]);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return array_map(
            fn (Maintenance $maintenance): array => $this->buildDashboardItem(
                type: 'maintenance',
                title: sprintf('Entretien %s', $maintenance->getMaintenanceType()?->getName() ?? 'prévu'),
                subtitle: $maintenance->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
                id: $maintenance->getId(),
                vehicleId: $maintenance->getVehicle()?->getId(),
                date: $maintenance->getPlannedAt(),
                now: $now,
                overdueLabel: 'En retard',
                upcomingLabel: 'Prévu',
            ),
            $qb->getQuery()->getResult(),
        );
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getUpcomingInsurances(User $user, \DateTimeImmutable $now, \DateTimeImmutable $next30Days): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('i', 'v')
            ->from(VehicleInsurance::class, 'i')
            ->join('i.vehicle', 'v')
            ->andWhere('i.isDeleted = false')
            ->andWhere('i.endDate IS NOT NULL')
            ->andWhere('i.endDate > :today')
            ->andWhere('i.endDate <= :next30Days')
            ->setParameter('today', new \DateTimeImmutable('today'))
            ->setParameter('next30Days', $next30Days);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return array_map(
            fn (VehicleInsurance $insurance): array => $this->buildDashboardItem(
                type: 'insurance',
                title: sprintf('Assurance %s', $insurance->getProviderName()),
                subtitle: $insurance->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
                id: $insurance->getId(),
                vehicleId: $insurance->getVehicle()?->getId(),
                date: $insurance->getEndDate(),
                now: $now,
                overdueLabel: 'Expirée',
                upcomingLabel: 'Expire',
            ),
            $qb->getQuery()->getResult(),
        );
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getUpcomingInspections(User $user, \DateTimeImmutable $now, \DateTimeImmutable $next30Days): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('vi', 'v')
            ->from(VehicleInspection::class, 'vi')
            ->join('vi.vehicle', 'v')
            ->andWhere('vi.isDeleted = false')
            ->andWhere(sprintf(
                self::LATEST_INSPECTION_CONDITION,
                VehicleInspection::class,
            ))
            ->andWhere('vi.validUntil <= :next30Days')
            ->setParameter('next30Days', $next30Days);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return array_map(
            fn (VehicleInspection $inspection): array => $this->buildDashboardItem(
                type: 'inspection',
                title: 'Contrôle technique',
                subtitle: $inspection->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
                id: $inspection->getId(),
                vehicleId: $inspection->getVehicle()?->getId(),
                date: $inspection->getValidUntil(),
                now: $now,
                overdueLabel: 'Expiré',
                upcomingLabel: 'Expire',
            ),
            $qb->getQuery()->getResult(),
        );
    }

    /**
     * Maintenance plans that are "due soon" or "overdue", with the same rules as
     * the vehicle page (MaintenancePlan::computeStatus). Without this, a plan
     * close to its due date was only visible on the vehicle itself.
     *
     * @return array<int, array<string, mixed>>
     */
    private function getUpcomingMaintenancePlans(User $user, \DateTimeImmutable $now): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('p', 'v', 'mt')
            ->from(MaintenancePlan::class, 'p')
            ->join('p.vehicle', 'v')
            ->join('p.maintenanceType', 'mt')
            ->andWhere('p.isDeleted = false')
            ->andWhere(self::VEHICLE_NOT_DELETED_CONDITION)
            ->andWhere(self::ACTIVE_VEHICLE_STATUS_CONDITION)
            ->setParameter('status', VehicleStatusEnum::Active);

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        $items = [];

        foreach ($qb->getQuery()->getResult() as $plan) {
            if (!$plan instanceof MaintenancePlan) {
                continue;
            }

            $status = $plan->computeStatus($now);

            if ($status !== MaintenancePlanStatusEnum::Overdue && $status !== MaintenancePlanStatusEnum::DueSoon) {
                continue;
            }

            $items[] = $this->buildPlanItem($plan, $status === MaintenancePlanStatusEnum::Overdue, $now);
        }

        return $items;
    }

    /**
     * @return array{type:string,severity:string,priority:int,title:string,subtitle:string,id:?int,vehicleId:?int,date:string,meta:string}
     */
    private function buildPlanItem(MaintenancePlan $plan, bool $isOverdue, \DateTimeImmutable $now): array
    {
        $nextDueAt = $plan->getNextDueAt()?->setTime(0, 0);
        $days = $nextDueAt !== null ? (int) $now->diff($nextDueAt)->format('%r%a') : null;
        $dateIsTheTrigger = $days !== null && ($isOverdue ? $days < 0 : $days <= MaintenancePlan::DUE_SOON_DAYS);

        if ($dateIsTheTrigger) {
            $date = $nextDueAt;
            $meta = $this->formatRelativeDueDate((int) $days, $isOverdue ? 'En retard' : 'Dû');
        } else {
            // Only the mileage criterion triggers: there is no date to sort on, so
            // the line is dated today.
            $date = $now;
            $remaining = $plan->getNextDueMileage() !== null && $plan->getVehicle()?->getLastMileage() !== null
                ? $plan->getNextDueMileage() - $plan->getVehicle()->getLastMileage()
                : 0;
            $meta = $isOverdue
                ? sprintf('En retard de %s km', number_format(abs($remaining), 0, ',', ' '))
                : sprintf('Dans %s km', number_format($remaining, 0, ',', ' '));
        }

        return [
            'type' => 'maintenance_plan',
            'severity' => $isOverdue ? 'danger' : 'warning',
            'priority' => $isOverdue ? 0 : 1,
            'title' => sprintf('Plan %s', $plan->getMaintenanceType()?->getName() ?? 'd\'entretien'),
            'subtitle' => $plan->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
            'id' => $plan->getId(),
            'vehicleId' => $plan->getVehicle()?->getId(),
            'date' => $this->formatDate($date),
            'meta' => $meta,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getRecentMaintenances(User $user, \DateTimeImmutable $last30Days, \DateTimeImmutable $now): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('m', 'v', 'mt')
            ->from(Maintenance::class, 'm')
            ->join('m.vehicle', 'v')
            ->join('m.maintenanceType', 'mt')
            ->andWhere(self::MAINTENANCE_NOT_DELETED_CONDITION)
            ->andWhere('m.finishedAt BETWEEN :last30Days AND :now')
            ->setParameter('last30Days', $last30Days)
            ->setParameter('now', $now->modify(self::NEXT_DAY_MODIFIER));

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return array_map(
            fn (Maintenance $maintenance): array => $this->buildRecentItem(
                type: 'maintenance',
                title: sprintf('Entretien %s réalisé', $maintenance->getMaintenanceType()?->getName() ?? ''),
                subtitle: $maintenance->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
                id: $maintenance->getId(),
                vehicleId: $maintenance->getVehicle()?->getId(),
                date: $maintenance->getFinishedAt(),
            ),
            $qb->getQuery()->getResult(),
        );
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getRecentInsurances(User $user, \DateTimeImmutable $last30Days, \DateTimeImmutable $now): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('i', 'v')
            ->from(VehicleInsurance::class, 'i')
            ->join('i.vehicle', 'v')
            ->andWhere('i.isDeleted = false')
            ->andWhere('i.createdAt BETWEEN :last30Days AND :now')
            ->setParameter('last30Days', $last30Days)
            ->setParameter('now', $now->modify(self::NEXT_DAY_MODIFIER));

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return array_map(
            fn (VehicleInsurance $insurance): array => $this->buildRecentItem(
                type: 'insurance',
                title: sprintf('Assurance %s ajoutée', $insurance->getProviderName()),
                subtitle: $insurance->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
                id: $insurance->getId(),
                vehicleId: $insurance->getVehicle()?->getId(),
                date: $insurance->getCreatedAt(),
            ),
            $qb->getQuery()->getResult(),
        );
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getRecentInspections(User $user, \DateTimeImmutable $last30Days, \DateTimeImmutable $now): array
    {
        $qb = $this->entityManager->createQueryBuilder()
            ->select('vi', 'v')
            ->from(VehicleInspection::class, 'vi')
            ->join('vi.vehicle', 'v')
            ->andWhere('vi.isDeleted = false')
            ->andWhere('vi.inspectionDate BETWEEN :last30Days AND :now')
            ->setParameter('last30Days', $last30Days)
            ->setParameter('now', $now->modify(self::NEXT_DAY_MODIFIER));

        $this->restrictVehicleToCurrentUser($qb, 'v', $user);

        return array_map(
            fn (VehicleInspection $inspection): array => $this->buildRecentItem(
                type: 'inspection',
                title: 'Contrôle technique ajouté',
                subtitle: $inspection->getVehicle()?->displayName() ?? self::UNKNOWN_VEHICLE_LABEL,
                id: $inspection->getId(),
                vehicleId: $inspection->getVehicle()?->getId(),
                date: $inspection->getInspectionDate(),
            ),
            $qb->getQuery()->getResult(),
        );
    }

    /**
     * @return array{type:string,severity:string,priority:int,title:string,subtitle:string,id:?int,vehicleId:?int,date:string,meta:string}
     */
    private function buildDashboardItem(
        string $type,
        string $title,
        string $subtitle,
        ?int $id,
        ?int $vehicleId,
        ?\DateTimeImmutable $date,
        \DateTimeImmutable $now,
        string $overdueLabel,
        string $upcomingLabel,
    ): array {
        $days = $date !== null ? (int) $now->diff($date)->format('%r%a') : 0;
        $isOverdue = $days < 0;

        return [
            'type' => $type,
            'severity' => $isOverdue ? 'danger' : 'warning',
            'priority' => $isOverdue ? 0 : 1,
            'title' => $title,
            'subtitle' => $subtitle,
            'id' => $id,
            'vehicleId' => $vehicleId,
            'date' => $this->formatDate($date),
            'meta' => $this->formatRelativeDueDate($days, $isOverdue ? $overdueLabel : $upcomingLabel),
        ];
    }

    /**
     * @return array{type:string,title:string,subtitle:string,id:?int,vehicleId:?int,date:string,meta:string}
     */
    private function buildRecentItem(string $type, string $title, string $subtitle, ?int $id, ?int $vehicleId, ?\DateTimeImmutable $date): array
    {
        return [
            'type' => $type,
            'title' => trim($title),
            'subtitle' => $subtitle,
            'id' => $id,
            'vehicleId' => $vehicleId,
            'date' => $this->formatDate($date),
            'meta' => $date?->format('d/m/Y') ?? '',
        ];
    }

    private function restrictVehicleToCurrentUser(QueryBuilder $queryBuilder, string $vehicleAlias, User $user): void
    {
        if ($this->authorizationChecker->isGranted('ROLE_ADMIN')) {
            return;
        }

        $queryBuilder
            ->andWhere(sprintf('%s.user = :currentUser', $vehicleAlias))
            ->setParameter('currentUser', $user);
    }

    private function formatDate(?\DateTimeImmutable $date): string
    {
        return $date?->format('Y-m-d') ?? '';
    }

    private function formatRelativeDueDate(int $days, string $label): string
    {
        if ($days === 0) {
            return sprintf('%s aujourd\'hui', $label);
        }

        if ($days < 0) {
            return sprintf('%s depuis %d j', $label, abs($days));
        }

        return sprintf('%s dans %d j', $label, $days);
    }
}

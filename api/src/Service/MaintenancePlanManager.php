<?php

namespace App\Service;

use App\Entity\Maintenance;
use App\Entity\MaintenancePlan;
use App\Enum\MaintenanceStatusEnum;
use App\Repository\MaintenancePlanRepository;
use App\Repository\MaintenanceRepository;

/**
 * Keeps maintenance plans in sync with the interventions that fulfil them.
 *
 * The plan only moves forward: completing an older intervention never makes
 * its "last done" reference go backwards.
 */
readonly class MaintenancePlanManager
{
    public function __construct(
        private MaintenancePlanRepository $plans,
        private MaintenanceRepository $maintenances,
    ) {}

    /**
     * Applies a completed intervention to the matching plan and copies the
     * resulting next due values on the intervention (read-only on the API).
     *
     * @return bool true when the plan or the intervention has been modified
     */
    public function syncFromMaintenance(Maintenance $maintenance): bool
    {
        $vehicle = $maintenance->getVehicle();
        $type = $maintenance->getMaintenanceType();
        $finishedAt = $maintenance->getFinishedAt();

        if (
            $vehicle === null
            || $type === null
            || $finishedAt === null
            || $maintenance->getStatus() !== MaintenanceStatusEnum::Completed
        ) {
            return false;
        }

        $plan = $this->plans->findActiveByVehicleAndType($vehicle, $type);

        if ($plan === null) {
            return false;
        }

        $doneAt = $finishedAt->setTime(0, 0);
        $lastDoneAt = $plan->getLastDoneAt();

        if ($lastDoneAt !== null && $doneAt < $lastDoneAt->setTime(0, 0)) {
            return false;
        }

        $plan
            ->setLastDoneAt($doneAt)
            ->setLastDoneMileage($maintenance->getMileage())
        ;

        $maintenance
            ->setNextDueAt($plan->getNextDueAt())
            ->setNextDueMileage($plan->getNextDueMileage())
        ;

        return true;
    }

    /**
     * Initialises a new plan from the latest completed intervention of the same
     * type, unless the user already provided its own reference.
     */
    public function initializeFromHistory(MaintenancePlan $plan): void
    {
        $vehicle = $plan->getVehicle();
        $type = $plan->getMaintenanceType();

        if (
            $vehicle === null
            || $type === null
            || $plan->getLastDoneAt() !== null
            || $plan->getLastDoneMileage() !== null
        ) {
            return;
        }

        $latest = $this->maintenances->findLatestCompletedByVehicleAndType($vehicle, $type);

        if ($latest?->getFinishedAt() === null) {
            return;
        }

        $plan
            ->setLastDoneAt($latest->getFinishedAt()->setTime(0, 0))
            ->setLastDoneMileage($latest->getMileage())
        ;
    }
}

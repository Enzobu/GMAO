<?php

namespace App\ApiPlatform\State;

use ApiPlatform\Metadata\DeleteOperationInterface;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\Metadata\Post;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\MaintenancePlan;
use App\Entity\User;
use App\Repository\MaintenancePlanRepository;
use App\Service\MaintenancePlanManager;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/** @implements ProcessorInterface<MaintenancePlan, MaintenancePlan|null> */
final readonly class MaintenancePlanStateProcessor implements ProcessorInterface
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private Security $security,
        private MaintenancePlanRepository $plans,
        private MaintenancePlanManager $planManager,
    ) {}

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): ?MaintenancePlan
    {
        if (!$data instanceof MaintenancePlan) {
            return null;
        }

        return $this->entityManager->wrapInTransaction(
            fn (): ?MaintenancePlan => $this->processPlan($data, $operation),
        );
    }

    private function processPlan(MaintenancePlan $plan, Operation $operation): ?MaintenancePlan
    {
        $this->denyUnlessAllowed($plan);

        if ($operation instanceof DeleteOperationInterface) {
            $plan->setIsDeleted(true);
            $this->entityManager->flush();

            return null;
        }

        if ($operation instanceof Post) {
            $this->guardCreation($plan);
            $this->planManager->initializeFromHistory($plan);
            $this->entityManager->persist($plan);
        }

        $this->entityManager->flush();

        return $plan;
    }

    private function denyUnlessAllowed(MaintenancePlan $plan): void
    {
        if ($this->security->isGranted('ROLE_ADMIN')) {
            return;
        }

        $user = $this->security->getUser();

        if (!$user instanceof User || $plan->getVehicle()?->getUser() !== $user) {
            throw new AccessDeniedHttpException('Vous ne pouvez gérer que les plans d’entretien de vos véhicules.');
        }
    }

    private function guardCreation(MaintenancePlan $plan): void
    {
        $vehicle = $plan->getVehicle();
        $type = $plan->getMaintenanceType();

        if ($vehicle === null || $vehicle->isDeleted()) {
            throw new BadRequestHttpException('Le véhicule sélectionné est introuvable.');
        }

        if ($type === null || $type->isDeleted()) {
            throw new BadRequestHttpException('Le type d’entretien sélectionné est introuvable.');
        }

        if ($this->plans->findActiveByVehicleAndType($vehicle, $type) !== null) {
            throw new ConflictHttpException('Un plan existe déjà pour ce type d’entretien sur ce véhicule.');
        }
    }
}

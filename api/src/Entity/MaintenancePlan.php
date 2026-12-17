<?php

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\ApiPlatform\State\MaintenancePlanStateProcessor;
use App\Entity\Trait\TimestampableEntityTrait;
use App\Enum\MaintenancePlanStatusEnum;
use App\Repository\MaintenancePlanRepository;
use App\Security\SecurityExpression;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

/**
 * Recurring maintenance rule of a vehicle (e.g. oil change every 10 000 km or 1 year).
 *
 * One non-deleted plan per vehicle and maintenance type; the vehicle and the type
 * can only be chosen at creation. Uniqueness is enforced by the state processor
 * because soft-deleted plans must not block the creation of a new one.
 */
#[ApiResource(
    operations: [
        new GetCollection(security: SecurityExpression::ROLE_USER),
        new Get(security: SecurityExpression::ROLE_USER),
        new Post(
            security: SecurityExpression::ROLE_USER,
            denormalizationContext: ['groups' => ['maintenance_plan:write', 'maintenance_plan:create']],
        ),
        new Patch(security: SecurityExpression::ADMIN_OR_VEHICLE_OWNER),
        new Delete(security: SecurityExpression::ADMIN_OR_VEHICLE_OWNER),
    ],
    normalizationContext: ['groups' => ['maintenance_plan:read']],
    denormalizationContext: ['groups' => ['maintenance_plan:write']],
    processor: MaintenancePlanStateProcessor::class,
)]
#[ORM\Entity(repositoryClass: MaintenancePlanRepository::class)]
#[ORM\HasLifecycleCallbacks]
class MaintenancePlan
{
    use TimestampableEntityTrait;

    public const DUE_SOON_DAYS = 30;
    public const DUE_SOON_MILEAGE = 1000;

    private const BUSINESS_DATE_MIN = '1800-01-01';
    private const BUSINESS_DATETIME_MAX = '2100-12-31 23:59:59';
    private const BUSINESS_DATE_RANGE_MESSAGE = 'La date doit être comprise entre le 01/01/1800 et le 31/12/2100.';

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['maintenance_plan:read', 'vehicle:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'maintenancePlans')]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull(message: 'Le véhicule est obligatoire.')]
    #[Groups(['maintenance_plan:read', 'maintenance_plan:create'])]
    private ?Vehicle $vehicle = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull(message: 'Le type d’entretien est obligatoire.')]
    #[Groups(['maintenance_plan:read', 'maintenance_plan:create', 'vehicle:read'])]
    private ?MaintenanceType $maintenanceType = null;

    #[ORM\Column(nullable: true)]
    #[Assert\Positive(message: 'L’intervalle kilométrique doit être strictement positif.')]
    #[Groups(['maintenance_plan:read', 'maintenance_plan:write', 'vehicle:read'])]
    private ?int $intervalMileage = null;

    #[ORM\Column(nullable: true)]
    #[Assert\Positive(message: 'L’intervalle en mois doit être strictement positif.')]
    #[Groups(['maintenance_plan:read', 'maintenance_plan:write', 'vehicle:read'])]
    private ?int $intervalMonths = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    #[Assert\Range(notInRangeMessage: self::BUSINESS_DATE_RANGE_MESSAGE, min: self::BUSINESS_DATE_MIN, max: self::BUSINESS_DATETIME_MAX)]
    #[Groups(['maintenance_plan:read', 'maintenance_plan:write', 'vehicle:read'])]
    private ?\DateTimeImmutable $lastDoneAt = null;

    #[ORM\Column(nullable: true)]
    #[Assert\PositiveOrZero(message: 'Le kilométrage ne peut pas être négatif.')]
    #[Groups(['maintenance_plan:read', 'maintenance_plan:write', 'vehicle:read'])]
    private ?int $lastDoneMileage = null;

    #[ORM\Column(options: ['default' => false])]
    #[Groups(['maintenance_plan:read', 'vehicle:read'])]
    private bool $isDeleted = false;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    #[Groups(['maintenance_plan:read'])]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    #[Groups(['maintenance_plan:read'])]
    private \DateTimeImmutable $updatedAt;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getVehicle(): ?Vehicle
    {
        return $this->vehicle;
    }

    public function setVehicle(?Vehicle $vehicle): static
    {
        $this->vehicle = $vehicle;

        return $this;
    }

    public function getMaintenanceType(): ?MaintenanceType
    {
        return $this->maintenanceType;
    }

    public function setMaintenanceType(?MaintenanceType $maintenanceType): static
    {
        $this->maintenanceType = $maintenanceType;

        return $this;
    }

    public function getIntervalMileage(): ?int
    {
        return $this->intervalMileage;
    }

    public function setIntervalMileage(?int $intervalMileage): static
    {
        $this->intervalMileage = $intervalMileage;

        return $this;
    }

    public function getIntervalMonths(): ?int
    {
        return $this->intervalMonths;
    }

    public function setIntervalMonths(?int $intervalMonths): static
    {
        $this->intervalMonths = $intervalMonths;

        return $this;
    }

    public function getLastDoneAt(): ?\DateTimeImmutable
    {
        return $this->lastDoneAt;
    }

    public function setLastDoneAt(?\DateTimeImmutable $lastDoneAt): static
    {
        $this->lastDoneAt = $lastDoneAt;

        return $this;
    }

    public function getLastDoneMileage(): ?int
    {
        return $this->lastDoneMileage;
    }

    public function setLastDoneMileage(?int $lastDoneMileage): static
    {
        $this->lastDoneMileage = $lastDoneMileage;

        return $this;
    }

    public function isDeleted(): bool
    {
        return $this->isDeleted;
    }

    public function setIsDeleted(bool $isDeleted): static
    {
        $this->isDeleted = $isDeleted;

        return $this;
    }

    #[Assert\Callback]
    public function validateIntervals(ExecutionContextInterface $context): void
    {
        if ($this->intervalMileage === null && $this->intervalMonths === null) {
            $context
                ->buildViolation('Renseignez un intervalle en kilomètres, en mois, ou les deux.')
                ->atPath('intervalMileage')
                ->addViolation()
            ;
        }
    }

    /**
     * Next due date, derived from the last realisation and the monthly interval.
     */
    #[Groups(['maintenance_plan:read', 'vehicle:read'])]
    public function getNextDueAt(): ?\DateTimeImmutable
    {
        if ($this->lastDoneAt === null || $this->intervalMonths === null) {
            return null;
        }

        return $this->lastDoneAt->modify(sprintf('+%d months', $this->intervalMonths));
    }

    /**
     * Next due mileage, derived from the last realisation and the mileage interval.
     */
    #[Groups(['maintenance_plan:read', 'vehicle:read'])]
    public function getNextDueMileage(): ?int
    {
        if ($this->lastDoneMileage === null || $this->intervalMileage === null) {
            return null;
        }

        return $this->lastDoneMileage + $this->intervalMileage;
    }

    #[Groups(['maintenance_plan:read', 'vehicle:read'])]
    public function getStatus(): MaintenancePlanStatusEnum
    {
        return $this->computeStatus(new \DateTimeImmutable('today'));
    }

    /**
     * The plan is late as soon as one of its two criteria is exceeded, and
     * due soon when one of them is within the warning window.
     */
    public function computeStatus(\DateTimeImmutable $today): MaintenancePlanStatusEnum
    {
        $nextDueAt = $this->getNextDueAt();
        $nextDueMileage = $this->getNextDueMileage();

        if ($nextDueAt === null && $nextDueMileage === null) {
            return MaintenancePlanStatusEnum::Unknown;
        }

        $currentMileage = $this->vehicle?->getLastMileage();
        $day = $today->setTime(0, 0);

        if (
            ($nextDueAt !== null && $nextDueAt->setTime(0, 0) < $day)
            || ($nextDueMileage !== null && $currentMileage !== null && $currentMileage > $nextDueMileage)
        ) {
            return MaintenancePlanStatusEnum::Overdue;
        }

        $soonLimit = $day->modify(sprintf('+%d days', self::DUE_SOON_DAYS));

        if (
            ($nextDueAt !== null && $nextDueAt->setTime(0, 0) <= $soonLimit)
            || (
                $nextDueMileage !== null
                && $currentMileage !== null
                && $nextDueMileage - $currentMileage <= self::DUE_SOON_MILEAGE
            )
        ) {
            return MaintenancePlanStatusEnum::DueSoon;
        }

        return MaintenancePlanStatusEnum::Ok;
    }

    #[ORM\PrePersist]
    public function onPrePersist(): void
    {
        $this->initializeTimestamps();
    }

    #[ORM\PreUpdate]
    public function onPreUpdate(): void
    {
        $this->refreshUpdatedAt();
    }
}

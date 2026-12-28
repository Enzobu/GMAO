<?php

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;

use ApiPlatform\Metadata\Get;

use ApiPlatform\Metadata\GetCollection;

use ApiPlatform\Metadata\Patch;

use ApiPlatform\Metadata\Post;

use Symfony\Component\Serializer\Annotation\Groups;

use App\ApiPlatform\State\MaintenanceStateProcessor;
use App\Entity\Trait\TimestampableEntityTrait;
use App\Enum\MaintenanceStatusEnum;
use App\Repository\MaintenanceRepository;
use App\Security\SecurityExpression;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;

#[ApiResource(
    operations: [
        new GetCollection(security: SecurityExpression::ROLE_USER),
        new Get(security: SecurityExpression::ROLE_USER),
        new Post(security: SecurityExpression::ROLE_USER),
        new Patch(security: SecurityExpression::ADMIN_OR_VEHICLE_OWNER),
        new Delete(security: SecurityExpression::ROLE_ADMIN),
    ],
    normalizationContext: ['groups' => ['maintenance:read']],
    denormalizationContext: ['groups' => ['maintenance:write']],
    processor: MaintenanceStateProcessor::class,
)]
#[ORM\Entity(repositoryClass: MaintenanceRepository::class)]
#[ORM\HasLifecycleCallbacks]
class Maintenance
{
    use TimestampableEntityTrait;

    private const BUSINESS_DATE_MIN = '1800-01-01';
    private const BUSINESS_DATE_MAX = '2100-12-31';
    private const BUSINESS_DATE_RANGE_MESSAGE = 'La date doit être comprise entre le 01/01/1800 et le 31/12/2100.';

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['maintenance:read', 'vehicle:read', 'maintenance_part:read', 'document:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'maintenances')]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['maintenance:read', 'maintenance:write'])]
    #[Assert\NotNull(message: 'Le véhicule est obligatoire.')]
    private ?Vehicle $vehicle = null;

    #[ORM\ManyToOne(inversedBy: 'maintenances')]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    #[Assert\NotNull(message: 'Le type d’entretien est obligatoire.')]
    private ?MaintenanceType $maintenanceType = null;

    #[ORM\Column(nullable: true)]
    #[Assert\PositiveOrZero(message: 'Le kilométrage ne peut pas être négatif.')]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?int $mileage = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    #[Assert\Range(notInRangeMessage: self::BUSINESS_DATE_RANGE_MESSAGE, min: self::BUSINESS_DATE_MIN, max: self::BUSINESS_DATE_MAX)]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?\DateTimeImmutable $startedAt = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    #[Assert\Range(notInRangeMessage: self::BUSINESS_DATE_RANGE_MESSAGE, min: self::BUSINESS_DATE_MIN, max: self::BUSINESS_DATE_MAX)]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?\DateTimeImmutable $finishedAt = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    #[Assert\Range(notInRangeMessage: self::BUSINESS_DATE_RANGE_MESSAGE, min: self::BUSINESS_DATE_MIN, max: self::BUSINESS_DATE_MAX)]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?\DateTimeImmutable $plannedAt = null;

    #[ORM\Column(enumType: MaintenanceStatusEnum::class)]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?MaintenanceStatusEnum $status = null;

    #[ORM\Column(options: ['default' => false])]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?bool $isExternal = false;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private ?string $notes = null;

    #[ORM\Column(nullable: true)]
    #[Assert\PositiveOrZero(message: 'Le kilométrage ne peut pas être négatif.')]
    #[Groups(['maintenance:read', 'vehicle:read'])]
    private ?int $nextDueMileage = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    #[Assert\Range(notInRangeMessage: self::BUSINESS_DATE_RANGE_MESSAGE, min: self::BUSINESS_DATE_MIN, max: self::BUSINESS_DATE_MAX)]
    #[Groups(['maintenance:read', 'vehicle:read'])]
    private ?\DateTimeImmutable $nextDueAt = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    #[Groups(['maintenance:read'])]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    #[Groups(['maintenance:read'])]
    private \DateTimeImmutable $updatedAt;

    /**
     * @var Collection<int, MaintenancePart>
     */
    #[ORM\OneToMany(targetEntity: MaintenancePart::class, mappedBy: 'maintenance', cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[Groups(['maintenance:read', 'maintenance:write'])]
    private Collection $maintenanceParts;

    #[ORM\Column(options: ['default' => false])]
    #[Groups(['maintenance:read', 'maintenance:write', 'vehicle:read'])]
    private bool $isDeleted = false;

    #[ORM\OneToMany(mappedBy: 'maintenance', targetEntity: Document::class, orphanRemoval: true)]
    #[Groups(['maintenance:read'])]
    private Collection $documents;

    public function __construct()
    {
        $this->maintenanceParts = new ArrayCollection();
        $this->documents = new ArrayCollection();
    }

    public function __clone()
    {
        if (!isset($this->maintenanceParts)) {
            return;
        }

        $snapshot = new ArrayCollection();

        foreach ($this->maintenanceParts as $maintenancePart) {
            $snapshot->add(clone $maintenancePart);
        }

        $this->maintenanceParts = $snapshot;
    }

    public function getId(): ?int
    {
        return $this->id;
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

    public function getMileage(): ?int
    {
        return $this->mileage;
    }

    public function setMileage(?int $mileage): static
    {
        $this->mileage = $mileage;

        return $this;
    }

    public function getStartedAt(): ?\DateTimeImmutable
    {
        return $this->startedAt;
    }

    public function setStartedAt(?\DateTimeImmutable $startedAt): static
    {
        // Dates only: drop any time of day so the value is the same before and after a reload.
        $this->startedAt = $startedAt?->setTime(0, 0);

        return $this;
    }

    public function getFinishedAt(): ?\DateTimeImmutable
    {
        return $this->finishedAt;
    }

    public function setFinishedAt(?\DateTimeImmutable $finishedAt): static
    {
        // Dates only: drop any time of day so the value is the same before and after a reload.
        $this->finishedAt = $finishedAt?->setTime(0, 0);

        return $this;
    }

    public function getPlannedAt(): ?\DateTimeImmutable
    {
        return $this->plannedAt;
    }

    public function setPlannedAt(?\DateTimeImmutable $plannedAt): static
    {
        // Dates only: drop any time of day so the value is the same before and after a reload.
        $this->plannedAt = $plannedAt?->setTime(0, 0);

        return $this;
    }

    public function getStatus(): ?MaintenanceStatusEnum
    {
        return $this->status;
    }

    public function setStatus(MaintenanceStatusEnum $status): static
    {
        $this->status = $status;

        return $this;
    }

    public function isExternal(): ?bool
    {
        return $this->isExternal;
    }

    public function setIsExternal(bool $isExternal): static
    {
        $this->isExternal = $isExternal;

        return $this;
    }

    public function getNotes(): ?string
    {
        return $this->notes;
    }

    public function setNotes(?string $notes): static
    {
        $this->notes = $notes;

        return $this;
    }

    public function getNextDueMileage(): ?int
    {
        return $this->nextDueMileage;
    }

    public function setNextDueMileage(?int $nextDueMileage): static
    {
        $this->nextDueMileage = $nextDueMileage;

        return $this;
    }

    public function getNextDueAt(): ?\DateTimeImmutable
    {
        return $this->nextDueAt;
    }

    public function setNextDueAt(?\DateTimeImmutable $nextDueAt): static
    {
        // Dates only: drop any time of day so the value is the same before and after a reload.
        $this->nextDueAt = $nextDueAt?->setTime(0, 0);

        return $this;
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

    /**
     * @return Collection<int, MaintenancePart>
     */
    public function getMaintenanceParts(): Collection
    {
        return $this->maintenanceParts;
    }

    public function addMaintenancePart(MaintenancePart $maintenancePart): static
    {
        if (!$this->maintenanceParts->contains($maintenancePart)) {
            $this->maintenanceParts->add($maintenancePart);
            $maintenancePart->setMaintenance($this);
        }

        return $this;
    }

    public function removeMaintenancePart(MaintenancePart $maintenancePart): static
    {
        if (
            $this->maintenanceParts->removeElement($maintenancePart)
            && $maintenancePart->getMaintenance() === $this
        ) {
            $maintenancePart->setMaintenance(null);
        }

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

    /**
     * @return Collection<int, Document>
     */
    public function getDocuments(): Collection
    {
        return $this->documents;
    }

    public function addDocument(Document $document): static
    {
        if (!$this->documents->contains($document)) {
            $this->documents->add($document);
            $document->setMaintenance($this);
        }

        return $this;
    }

    public function removeDocument(Document $document): static
    {
        if (
            $this->documents->removeElement($document)
            && $document->getMaintenance() === $this
        ) {
            $document->setIsDeleted(true);
        }

        return $this;
    }
}

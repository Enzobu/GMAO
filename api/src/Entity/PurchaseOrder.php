<?php

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\ApiPlatform\State\PurchaseOrderStateProcessor;
use App\Repository\PurchaseOrderRepository;
use App\Security\SecurityExpression;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

// Named PurchaseOrder because ORDER is a reserved word in SQL and DQL.
#[ApiResource(
    operations: [
        new GetCollection(security: SecurityExpression::ROLE_USER),
        new Get(security: SecurityExpression::ROLE_USER),
        new Post(security: SecurityExpression::ROLE_ADMIN),
        new Patch(security: SecurityExpression::ROLE_ADMIN),
        new Delete(security: SecurityExpression::ROLE_ADMIN),
    ],
    normalizationContext: ['groups' => ['purchase_order:read']],
    denormalizationContext: ['groups' => ['purchase_order:write']],
    processor: PurchaseOrderStateProcessor::class,
)]
#[ORM\Entity(repositoryClass: PurchaseOrderRepository::class)]
#[ORM\Table(name: 'purchase_order')]
#[ORM\HasLifecycleCallbacks]
class PurchaseOrder
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['purchase_order:read', 'document:read'])]
    private ?int $id = null;

    #[ORM\Column(type: Types::DATE_IMMUTABLE)]
    #[Groups(['purchase_order:read', 'purchase_order:write'])]
    #[Assert\NotNull(message: 'La date est obligatoire.')]
    private ?\DateTimeImmutable $orderedAt = null;

    #[ORM\ManyToOne(inversedBy: 'orders')]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['purchase_order:read', 'purchase_order:write'])]
    #[Assert\NotNull(message: 'Le fournisseur est obligatoire.')]
    private ?Supplier $supplier = null;

    #[ORM\Column(length: 100, nullable: true)]
    #[Groups(['purchase_order:read', 'purchase_order:write'])]
    #[Assert\Length(max: 100, maxMessage: 'Le numéro de commande ne peut pas dépasser {{ limit }} caractères.')]
    private ?string $reference = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    #[Groups(['purchase_order:read', 'purchase_order:write'])]
    private ?string $notes = null;

    /**
     * @var Collection<int, Vehicle>
     */
    #[ORM\ManyToMany(targetEntity: Vehicle::class)]
    #[ORM\JoinTable(name: 'purchase_order_vehicle')]
    #[Groups(['purchase_order:read', 'purchase_order:write'])]
    private Collection $vehicles;

    /**
     * @var Collection<int, Document>
     */
    #[ORM\OneToMany(mappedBy: 'purchaseOrder', targetEntity: Document::class, orphanRemoval: true)]
    #[Groups(['purchase_order:read'])]
    private Collection $documents;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    #[Groups(['purchase_order:read'])]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    #[Groups(['purchase_order:read'])]
    private \DateTimeImmutable $updatedAt;

    #[ORM\Column(options: ['default' => false])]
    #[Groups(['purchase_order:read', 'purchase_order:write'])]
    private bool $isDeleted = false;

    public function __construct()
    {
        $this->vehicles = new ArrayCollection();
        $this->documents = new ArrayCollection();
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = new \DateTimeImmutable();
    }

    #[ORM\PreUpdate]
    public function touch(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getOrderedAt(): ?\DateTimeImmutable
    {
        return $this->orderedAt;
    }

    public function setOrderedAt(?\DateTimeImmutable $orderedAt): static
    {
        $this->orderedAt = $orderedAt?->setTime(0, 0);

        return $this;
    }

    public function getSupplier(): ?Supplier
    {
        return $this->supplier;
    }

    public function setSupplier(?Supplier $supplier): static
    {
        $this->supplier = $supplier;

        return $this;
    }

    public function getReference(): ?string
    {
        return $this->reference;
    }

    public function setReference(?string $reference): static
    {
        $reference = $reference === null ? null : trim($reference);
        $this->reference = $reference === '' ? null : $reference;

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

    /**
     * @return Collection<int, Vehicle>
     */
    public function getVehicles(): Collection
    {
        return $this->vehicles;
    }

    public function addVehicle(Vehicle $vehicle): static
    {
        if (!$this->vehicles->contains($vehicle)) {
            $this->vehicles->add($vehicle);
        }

        return $this;
    }

    public function removeVehicle(Vehicle $vehicle): static
    {
        $this->vehicles->removeElement($vehicle);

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
            $document->setPurchaseOrder($this);
        }

        return $this;
    }

    public function removeDocument(Document $document): static
    {
        if (
            $this->documents->removeElement($document)
            && $document->getPurchaseOrder() === $this
        ) {
            $document->setPurchaseOrder(null);
        }

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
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
}

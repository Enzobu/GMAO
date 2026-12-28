<?php

namespace App\ApiPlatform\State;

use ApiPlatform\Metadata\DeleteOperationInterface;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\PurchaseOrder;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * @implements ProcessorInterface<PurchaseOrder, PurchaseOrder|null>
 */
final readonly class PurchaseOrderStateProcessor implements ProcessorInterface
{
    public function __construct(
        private EntityManagerInterface $entityManager,
    ) {}

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): ?PurchaseOrder
    {
        if (!$data instanceof PurchaseOrder) {
            return null;
        }

        if ($operation instanceof DeleteOperationInterface) {
            // Soft delete keeps the invoices on disk and in the database, like other resources.
            $data->setIsDeleted(true);
            $this->entityManager->flush();

            return null;
        }

        $supplier = $data->getSupplier();
        if ($supplier !== null && $supplier->isDeleted()) {
            throw new ConflictHttpException('Sélectionnez un fournisseur actif.');
        }

        if ($data->getId() === null) {
            $this->entityManager->persist($data);
        }

        $this->entityManager->flush();

        return $data;
    }
}

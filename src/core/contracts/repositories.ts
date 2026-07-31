import { ExecutionContext } from "../runtime/context";
import { Entity, DesignJSON } from "../domain/types";

/**
 * Interface Repository pattern for Projects.
 * Handles persistence operations.
 */
export interface ProjectRepository {
  findById(id: string, context: ExecutionContext): Promise<DesignJSON | null>;
  save(projectId: string, data: DesignJSON, context: ExecutionContext): Promise<void>;
  delete(id: string, context: ExecutionContext): Promise<void>;
}

/**
 * Interface Repository for Component Definitions.
 */
export interface ComponentRepository {
  findByName(name: string, context: ExecutionContext): Promise<Entity | null>;
  listByCategory(category: string, context: ExecutionContext): Promise<Entity[]>;
}

/**
 * Interface Repository for Assets.
 */
export interface AssetRepository {
  findById(id: string, context: ExecutionContext): Promise<IAssetMetadata | null>;
  save(asset: IAssetMetadata, context: ExecutionContext): Promise<void>;
}

export interface IAssetMetadata {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly url: string;
  readonly mimeType: string;
  readonly fileSize: number;
}

/**
 * Interface Repository for Experiments.
 */
export interface ExperimentRepository {
  getActiveExperiments(context: ExecutionContext): Promise<IExperimentVariant[]>;
}

export interface IExperimentVariant {
  readonly id: string;
  readonly name: string;
  readonly variants: string[];
}

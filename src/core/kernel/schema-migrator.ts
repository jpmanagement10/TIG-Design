import { DesignJSON } from "../domain/types";

export interface MigrationResult {
  readonly migrated: boolean;
  readonly originalVersion: string;
  readonly currentVersion: string;
  readonly design: DesignJSON;
}

/**
 * Architecture Governance Schema Migrator.
 * Upgrades legacy DesignJSON schema versions safely to canonical latest specs.
 */
export class SchemaMigrator {
  public static readonly LATEST_VERSION = "1.0.0";

  /**
   * Upgrades a DesignJSON object to latest schema specifications if legacy.
   */
  public static migrateToLatest(rawDesign: any): MigrationResult {
    if (!rawDesign || typeof rawDesign !== "object") {
      throw new Error("SchemaMigrator: Invalid design input. Expected object.");
    }

    const originalVersion = rawDesign.schemaVersion || "0.9.0";
    let migrated = false;
    const design: any = JSON.parse(JSON.stringify(rawDesign));

    if (originalVersion !== this.LATEST_VERSION) {
      migrated = true;
      design.schemaVersion = this.LATEST_VERSION;

      // Ensure required core properties exist
      if (!design.activeThemeId) {
        design.activeThemeId = "default-light";
      }

      if (!design.themes) {
        design.themes = {
          "default-light": {
            id: "default-light",
            name: "Default Light Theme",
            palette: {
              "color.primary": "#3B82F6",
            },
            typography: {
              "font.heading": "Inter",
            },
          },
        };
      }

      if (!design.tokens) {
        design.tokens = {};
      }

      if (!design.entities) {
        design.entities = {};
      }

      if (!design.rootEntityId) {
        const firstId = Object.keys(design.entities)[0] || "root-placeholder";
        design.rootEntityId = firstId;
      }
    }

    return {
      migrated,
      originalVersion,
      currentVersion: this.LATEST_VERSION,
      design: design as DesignJSON,
    };
  }
}

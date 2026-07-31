import { eventBus } from "@/lib/events/event-bus";
import { AuditService } from "@/lib/audit/audit-service";
import { ExportFormat, ExportRequest, ExportResult, ExporterAdapter } from "./types";
import {
  TailwindHtmlExporter,
  VanillaHtmlExporter,
  ReactExporter,
  NextJsExporter,
  FigmaJsonExporter,
  SwiftUiExporter,
  JsonExporter,
} from "./adapters";

export class ExportEngineService {
  private static exporters = new Map<ExportFormat, ExporterAdapter>();

  static {
    // Register all default pluggable exporters
    const adapters: ExporterAdapter[] = [
      new TailwindHtmlExporter(),
      new VanillaHtmlExporter(),
      new ReactExporter(),
      new NextJsExporter(),
      new FigmaJsonExporter(),
      new SwiftUiExporter(),
      new JsonExporter(),
    ];

    adapters.forEach((adapter) => {
      this.exporters.set(adapter.format, adapter);
    });
  }

  /**
   * Register or override an exporter adapter at runtime
   */
  public static registerExporter(adapter: ExporterAdapter): void {
    this.exporters.set(adapter.format, adapter);
  }

  /**
   * Get all supported formats
   */
  public static getSupportedFormats(): ExportFormat[] {
    return Array.from(this.exporters.keys());
  }

  /**
   * Execute an export request using the appropriate adapter
   */
  public static async exportProject(request: ExportRequest): Promise<ExportResult> {
    const adapter = this.exporters.get(request.format);

    if (!adapter) {
      throw new Error(`Unsupported export format: ${request.format}. Supported formats: ${this.getSupportedFormats().join(", ")}`);
    }

    const result = await adapter.export(request);

    // Emit domain event & audit log if workspace/user context is provided
    if (request.workspaceId || request.userId) {
      try {
        eventBus.emitDomainEvent({
          eventType: "PROJECT_EXPORTED",
          workspaceId: request.workspaceId || undefined,
          userId: request.userId || undefined,
          entityType: "project",
          entityId: request.projectId,
          newValueJson: {
            format: result.format,
            filename: result.filename,
            wcagCompliant: result.wcagCompliant,
            componentCount: result.metadata?.componentCount || 0,
          },
        });
      } catch (error) {
        console.error("Failed to emit PROJECT_EXPORTED domain event:", error);
      }
    }

    return result;
  }
}

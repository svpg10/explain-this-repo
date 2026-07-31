import { ArchitectureDiagramResult } from '../types';

/**
 * Auto-generates a clean, module-level Mermaid architecture diagram from repository file paths.
 */
export function generateArchDiagram(
  fileTreeListing: string,
  readmeContent: string | null = null
): ArchitectureDiagramResult {
  const paths = fileTreeListing.split('\n').map((p) => p.trim()).filter(Boolean);

  if (paths.length < 3) {
    return {
      diagrammable: false,
      mermaidSyntax: null,
      moduleSummary: [],
      reason: 'Repository contains too few files to construct a module architecture diagram.',
    };
  }

  // Group files into high-level modules based on top-level directory structure
  const moduleMap: Record<string, { role: string; files: string[]; count: number }> = {};

  const categorizeModule = (dirName: string): string => {
    const lower = dirName.toLowerCase();
    if (/entry|index|main|server|app\.ts|app\.js/i.test(lower)) return 'Entry Point';
    if (/component|view|ui|page|screen|widget/i.test(lower)) return 'UI & Views';
    if (/route|controller|api|handler|endpoint/i.test(lower)) return 'API & Routing Layer';
    if (/service|provider|helper|client|sdk/i.test(lower)) return 'Services & External Logic';
    if (/db|model|entity|store|schema|repository|data/i.test(lower)) return 'Data & Storage Layer';
    if (/util|hook|common|shared|lib/i.test(lower)) return 'Utilities & Shared Core';
    if (/test|spec|mock/i.test(lower)) return 'Test Suite';
    return 'Domain Logic';
  };

  for (const path of paths) {
    const parts = path.split('/');
    let moduleKey = '';

    if (parts.length === 1) {
      // Root file (e.g., server.ts, index.html, App.tsx, package.json)
      const fileName = parts[0];
      if (/server|app|index|main/i.test(fileName)) {
        moduleKey = 'Root Application Entry';
      } else {
        continue;
      }
    } else {
      // e.g. src/components/Header.tsx -> src/components
      if (parts[0] === 'src' || parts[0] === 'lib' || parts[0] === 'app') {
        moduleKey = parts.length >= 3 ? `${parts[0]}/${parts[1]}` : parts[0];
      } else {
        moduleKey = parts[0];
      }
    }

    if (!moduleMap[moduleKey]) {
      const role = categorizeModule(moduleKey);
      moduleMap[moduleKey] = { role, files: [], count: 0 };
    }

    moduleMap[moduleKey].files.push(path);
    moduleMap[moduleKey].count++;
  }

  const moduleKeys = Object.keys(moduleMap);

  if (moduleKeys.length < 2) {
    return {
      diagrammable: false,
      mermaidSyntax: null,
      moduleSummary: [],
      reason: 'Architecture is concentrated in a single folder without distinct sub-modules.',
    };
  }

  const moduleSummary = moduleKeys.map((key) => ({
    name: key,
    role: moduleMap[key].role,
    fileCount: moduleMap[key].count,
  }));

  // Build clean Mermaid graph TD syntax
  let mermaid = 'graph TD\n';
  mermaid += '    %% Auto-generated Architecture Diagram by Explain This Repo\n';

  // Sanitize IDs for Mermaid
  const sanitizeId = (str: string) => str.replace(/[^a-zA-Z0-9]/g, '_');

  // Group nodes by style class
  const classAssignments: Record<string, string[]> = {
    entryNode: [],
    dataNode: [],
    apiNode: [],
    uiNode: [],
    defaultNode: [],
  };

  // Node definitions with clean labels and distinct icons
  moduleKeys.forEach((key) => {
    const id = sanitizeId(key);
    const mod = moduleMap[key];
    const safeKey = key.replace(/["\\]/g, '');
    const label = `${safeKey} (${mod.count} files)`;

    if (mod.role === 'Entry Point' || key.includes('Entry') || key.includes('Root')) {
      mermaid += `    ${id}["🚀 ${label}"]\n`;
      classAssignments.entryNode.push(id);
    } else if (mod.role === 'Data & Storage Layer') {
      mermaid += `    ${id}["💾 ${label}"]\n`;
      classAssignments.dataNode.push(id);
    } else if (mod.role === 'API & Routing Layer') {
      mermaid += `    ${id}["🌐 ${label}"]\n`;
      classAssignments.apiNode.push(id);
    } else if (mod.role === 'UI & Views') {
      mermaid += `    ${id}["🎨 ${label}"]\n`;
      classAssignments.uiNode.push(id);
    } else {
      mermaid += `    ${id}["📦 ${label}"]\n`;
      classAssignments.defaultNode.push(id);
    }
  });

  mermaid += '\n    %% Directional Relationships\n';

  // Infer topological connections between modules
  const entryNodes = moduleKeys.filter((k) => moduleMap[k].role === 'Entry Point' || k.includes('Entry'));
  const uiNodes = moduleKeys.filter((k) => moduleMap[k].role === 'UI & Views');
  const apiNodes = moduleKeys.filter((k) => moduleMap[k].role === 'API & Routing Layer');
  const serviceNodes = moduleKeys.filter((k) => moduleMap[k].role === 'Services & External Logic' || moduleMap[k].role === 'Domain Logic');
  const dataNodes = moduleKeys.filter((k) => moduleMap[k].role === 'Data & Storage Layer');
  const utilNodes = moduleKeys.filter((k) => moduleMap[k].role === 'Utilities & Shared Core');

  let edgesCount = 0;

  // Connection rules
  if (entryNodes.length > 0) {
    entryNodes.forEach((entry) => {
      uiNodes.forEach((ui) => {
        if (entry !== ui) {
          mermaid += `    ${sanitizeId(entry)} -->|Renders| ${sanitizeId(ui)}\n`;
          edgesCount++;
        }
      });
      apiNodes.forEach((api) => {
        if (entry !== api) {
          mermaid += `    ${sanitizeId(entry)} -->|Routes to| ${sanitizeId(api)}\n`;
          edgesCount++;
        }
      });
    });
  }

  uiNodes.forEach((ui) => {
    apiNodes.forEach((api) => {
      if (ui !== api) {
        mermaid += `    ${sanitizeId(ui)} -->|Fetches| ${sanitizeId(api)}\n`;
        edgesCount++;
      }
    });
    serviceNodes.forEach((service) => {
      if (ui !== service) {
        mermaid += `    ${sanitizeId(ui)} -->|Uses| ${sanitizeId(service)}\n`;
        edgesCount++;
      }
    });
  });

  apiNodes.forEach((api) => {
    serviceNodes.forEach((service) => {
      if (api !== service) {
        mermaid += `    ${sanitizeId(api)} -->|Invokes| ${sanitizeId(service)}\n`;
        edgesCount++;
      }
    });
    dataNodes.forEach((data) => {
      if (api !== data) {
        mermaid += `    ${sanitizeId(api)} -->|Queries| ${sanitizeId(data)}\n`;
        edgesCount++;
      }
    });
  });

  serviceNodes.forEach((service) => {
    dataNodes.forEach((data) => {
      if (service !== data) {
        mermaid += `    ${sanitizeId(service)} -->|Reads/Writes| ${sanitizeId(data)}\n`;
        edgesCount++;
      }
    });
    utilNodes.forEach((util) => {
      if (service !== util) {
        mermaid += `    ${sanitizeId(service)} -->|Imports| ${sanitizeId(util)}\n`;
        edgesCount++;
      }
    });
  });

  // Fallback sequential linking if no edges matched heuristics
  if (edgesCount === 0 && moduleKeys.length >= 2) {
    for (let i = 0; i < moduleKeys.length - 1; i++) {
      mermaid += `    ${sanitizeId(moduleKeys[i])} --> ${sanitizeId(moduleKeys[i + 1])}\n`;
    }
  }

  // Styling classes
  mermaid += '\n    classDef entryNode fill:#4648d4,stroke:#393bb9,color:#fff,stroke-width:2px;\n';
  mermaid += '    classDef apiNode fill:#e0e7ff,stroke:#6366f1,color:#1e1b4b,stroke-width:2px;\n';
  mermaid += '    classDef dataNode fill:#fef3c7,stroke:#f59e0b,color:#78350f,stroke-width:2px;\n';
  mermaid += '    classDef uiNode fill:#ecfdf5,stroke:#10b981,color:#064e3b,stroke-width:2px;\n';
  mermaid += '    classDef defaultNode fill:#f3f4f6,stroke:#9ca3af,color:#1f2937,stroke-width:1px;\n\n';

  Object.entries(classAssignments).forEach(([className, ids]) => {
    if (ids.length > 0) {
      mermaid += `    class ${ids.join(',')} ${className};\n`;
    }
  });

  return {
    diagrammable: true,
    mermaidSyntax: mermaid,
    moduleSummary,
  };
}

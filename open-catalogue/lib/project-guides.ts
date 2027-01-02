import type { Text } from "./catalogue";

/**
 * Extra developer details for projects whose source is public.
 * Everything here comes from the public repository's README or contributing guide.
 * Private or in-review projects deliberately have no entry: do not add their source, commands or examples.
 */
export type ProjectGuide = {
  requirements?: Text;
  example?: { code: string };
  contribute?: string;
};

export const projectGuides: Record<string, ProjectGuide> = {
  bloodtts: {
    requirements: {
      en: "Blood 0.0.28, a recent Clang, CMake, git and jq; the voice model is downloaded separately from Hugging Face.",
      fr: "Blood 0.0.28, une version récente de Clang, CMake, git et jq ; le modèle vocal se télécharge séparément depuis Hugging Face.",
    },
  },
  "shadcn-opentui": {
    example: {
      code: `import { Terminal } from "@/components/ui/terminal"

const commands = {
  status: {
    name: "status",
    description: "Show service status",
    handler: async (_args, context) => {
      context?.addLine?.("Service: healthy", "success")
    },
  },
}

export default function App() {
  return (
    <Terminal
      commands={commands}
      welcomeMessage={["Agent console ready", "Try: status"]}
    />
  )
}`,
    },
  },
  "sequence-flow": {
    example: {
      code: `import { SequenceDiagram } from "@/components/ui/sequence-diagram"

const chart = \`sequenceDiagram
    participant B as Browser
    participant S as Server
    B->>S: Request
    S-->>B: Response\`

export function Example() {
  return (
    <div className="h-[400px]">
      <SequenceDiagram chart={chart} />
    </div>
  )
}`,
    },
  },
  girl: {
    requirements: {
      en: "Go 1.27.4 or later.",
      fr: "Go 1.27.4 ou plus récent.",
    },
    example: {
      code: `go install github.com/canadian-ai/girl/cmd/girl@latest
girl next /path/to/your/repo`,
    },
    contribute: "https://github.com/canadian-ai/girl/blob/master/CONTRIBUTING.md",
  },
  "favicon-generator": {
    example: {
      code: `bunx @canadianai/favicon-manager analyze owner/repo
bunx @canadianai/favicon-manager apply owner/repo --text "CA" --background "#3B82F6"`,
    },
  },
  "v0-templates": {
    requirements: {
      en: "Node 20 or later. The offline checks need no credentials or dependencies.",
      fr: "Node 20 ou plus récent. Les vérifications hors ligne n’exigent ni identifiants ni dépendances.",
    },
    example: {
      code: `npm test
npm run repro:catalog`,
    },
  },
  "agent-clean": {
    requirements: {
      en: "Go 1.25 or newer.",
      fr: "Go 1.25 ou plus récent.",
    },
    example: {
      code: "go run ./cmd/agentclean",
    },
  },
  archives: {
    requirements: {
      en: "A Node.js version supported by Next.js 16, plus pnpm (Corepack can enable it).",
      fr: "Une version de Node.js prise en charge par Next.js 16, ainsi que pnpm (Corepack peut l’activer).",
    },
    example: {
      code: `corepack enable
pnpm install
pnpm dev`,
    },
  },
};

export const guideFor = (slug: string) => projectGuides[slug] ?? null;

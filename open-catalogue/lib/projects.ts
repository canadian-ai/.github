export type Project = {slug:string;name:string;category:string;license:string|null;description:string;url?:string};
export const projects:Project[]=[
{slug:"bloodtts",name:"BloodTTS",category:"Developer tools",license:"MIT",description:"Text to speech in English and French that runs in your browser or on your own machine, with captions timed to every word.",url:"https://blood-tts.canadian-ai.ca/"},
{slug:"shadcn-opentui",name:"Shadcn OpenTUI",category:"Developer tools",license:"MIT",description:"Inspectable React terminal components for agent consoles and streaming workflows.",url:"https://opentui.canadian-ai.app/docs"},
{slug:"sequence-flow",name:"Sequence Flow",category:"Developer tools",license:"MIT",description:"Turn Mermaid sequence diagrams into interactive React Flow diagrams.",url:"https://sequence-flow.canadian-ai.app/"},
{slug:"girl",name:"GIRL",category:"Developer tools",license:"Apache-2.0",description:"Grammar-informed refactoring language for AI coding agents.",url:"https://girl.canadian-ai.ca/"},
{slug:"v0-templates",name:"v0 Templates",category:"Design & web",license:"MIT",description:"Reusable templates and references for building web interfaces.",url:"https://v0-templates.vercel.app"},
{slug:"favicon-generator",name:"Favicon Generator",category:"Design & web",license:"MIT",description:"Generate favicons for websites and applications.",url:"https://favicon.canadian-ai.app/"},
{slug:"agent-clean",name:"AgentClean",category:"Developer tools",license:null,description:"Preview and clean optional automated attribution in Git history.",url:"https://agentclean.vercel.app"},
{slug:"og-image-generator",name:"OG Image Generator",category:"Design & web",license:null,description:"Client-side social preview image generation with Takumi WASM.",url:"https://og-image-video.vercel.app"},
{slug:"archives",name:"Canadian AI Archives",category:"Research & culture",license:null,description:"Explore the history of Canadian AI through its early research magazines.",url:"https://archives.canadian-ai.ca/"}
];
export const roadmap=[
{name:"Open Motion",description:"Dependency-free springs, easings and stagger timing."},
{name:"Open MCP",description:"Small TypeScript toolkit for building and using MCP servers."},
{name:"Open Verify",description:"Reusable verification journeys and evidence."},
{name:"Open Demo",description:"Scriptable product demos, timelines and captions."},
{name:"Open Theme",description:"A neutral, accessible theme with contrast checks."},
{name:"Blood Sigil",description:"Experimental configuration validation and change planning."},
{name:"Bloodwind",description:"Exploring a portable web framework and deployment workflow."},
{name:"Bloodclip",description:"Exploring automated video clipping workflows."}
];

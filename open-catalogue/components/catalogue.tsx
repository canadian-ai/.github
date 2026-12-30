"use client";
import {useMemo,useState} from "react";
import {ArrowUpRight, Github, Search, X} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Card,CardHeader,CardTitle,CardDescription,CardFooter} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {Input} from "@/components/ui/input";
import type {Project} from "@/lib/projects";
const filters=[["all","All projects"],["licensed","Open source"],["public","Public source"]] as const;
export function Catalogue({projects}:{projects:Project[]}) {
const [query,setQuery]=useState("");
const [filter,setFilter]=useState<"all"|"licensed"|"public">("all");
const visible=useMemo(()=>projects.filter(p=>(filter==="all"||(filter==="licensed"?Boolean(p.license):!p.license))&&[p.name,p.category,p.slug,p.description,p.license].join(" ").toLowerCase().includes(query.trim().toLowerCase())),[projects,filter,query]);
return <section id="projects" aria-labelledby="projects-title" className="scroll-mt-24 border-t pt-8 md:pt-12">
<div className="flex flex-wrap items-end justify-between gap-4 mb-7"><div><h2 id="projects-title" className="font-serif text-3xl tracking-tight sm:text-4xl">Public projects</h2><p className="mt-2 text-sm text-muted-foreground">Explore the source code, documentation and live tools.</p></div><p role="status" className="text-sm tabular-nums text-muted-foreground">{visible.length} {visible.length===1?"project":"projects"}</p></div>
<div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center"><div className="relative flex-1"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input aria-label="Search projects" type="search" className="h-11 pl-10 pr-11 rounded-none text-base" placeholder="Search projects" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<Button aria-label="Clear search" variant="ghost" size="icon" className="absolute right-1 top-1" onClick={()=>setQuery("")}><X/></Button>}</div><div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects">{filters.map(([key,label])=><Button key={key} size="xl" className="flex-1 px-4 text-sm" variant={filter===key?"default":"outline"} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</Button>)}</div></div>
{visible.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visible.map(p=><Card key={p.slug} className="group gap-5 rounded-none shadow-none border-border transition-colors hover:border-[var(--cai-color-border-neutral-medium)] bg-background">
<CardHeader className="flex-1 content-start"><div className="flex flex-wrap justify-between items-center gap-2 mb-3"><span className="text-xs text-muted-foreground">{p.category}</span><Badge variant="outline" className="rounded-none">{p.license??"Public source"}</Badge></div><CardTitle><h3 className="text-xl font-semibold tracking-tight"><a className="hover:underline underline-offset-4" href={"https://github.com/canadian-ai/"+p.slug}>{p.name}</a></h3></CardTitle><CardDescription className="leading-relaxed mt-1">{p.description}</CardDescription></CardHeader>
<CardFooter className="flex-row items-center flex-wrap gap-2"><Button variant="outline" size="sm" asChild><a aria-label={"GitHub: "+p.name} href={"https://github.com/canadian-ai/"+p.slug}><Github/>GitHub</a></Button>{p.url&&<Button variant="ghost" size="sm" asChild><a aria-label={"Explore "+p.name} href={p.url}>Explore <ArrowUpRight className="size-3.5"/></a></Button>}</CardFooter></Card>)}</div>:<Card className="rounded-none border-dashed shadow-none py-12 text-center"><CardHeader><CardTitle>No matching projects</CardTitle><CardDescription>Try a different search or reset your filters.</CardDescription></CardHeader><CardFooter className="justify-center"><Button onClick={()=>{setFilter("all");setQuery("")}} variant="outline">Reset filters</Button></CardFooter></Card>}
</section>}

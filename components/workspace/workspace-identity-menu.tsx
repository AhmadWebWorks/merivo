"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Copy, Fingerprint, Settings, ShieldCheck } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function WorkspaceIdentityMenu({ name, email, role, workspaceName, workspaceId }: { name: string; email: string; role: string; workspaceName: string; workspaceId: string }) {
  const [copied, setCopied] = useState(false)
  const initials = name.split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0]).join("").toUpperCase() || "M"
  async function copyId() {
    try { await navigator.clipboard.writeText(workspaceId); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { setCopied(false) }
  }
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="ghost" className="h-10 gap-2 rounded-xl px-2" aria-label="Account and workspace identity">
      <Avatar className="size-8"><AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials}</AvatarFallback></Avatar>
      <span className="hidden min-w-0 text-left sm:block"><span className="block max-w-36 truncate text-xs font-semibold">{name}</span><span className="block max-w-36 truncate text-[10px] text-muted-foreground">{workspaceName}</span></span>
    </Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-72">
      <DropdownMenuLabel className="flex flex-col gap-1"><span className="text-sm font-semibold">{name}</span><span className="text-xs font-normal text-muted-foreground">{email}</span><span className="mt-1 inline-flex w-fit items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[10px] font-semibold capitalize text-primary"><ShieldCheck className="size-3"/> {role}</span></DropdownMenuLabel>
      <DropdownMenuSeparator/>
      <div className="px-2 py-2"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Workspace ID</p><div className="mt-1 flex items-center gap-2"><Fingerprint className="size-4 shrink-0 text-muted-foreground"/><code className="min-w-0 flex-1 truncate text-[11px]">{workspaceId}</code><Button type="button" variant="outline" size="icon" className="size-8 shrink-0" onClick={copyId} aria-label="Copy workspace ID">{copied ? <Check className="size-3.5"/> : <Copy className="size-3.5"/>}</Button></div>{copied && <p role="status" className="mt-1 text-[10px] text-emerald-600">Workspace ID copied</p>}</div>
      <DropdownMenuSeparator/>
      <DropdownMenuItem asChild><Link href="/workspace/settings"><Settings className="mr-2 size-4"/>Settings</Link></DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
}

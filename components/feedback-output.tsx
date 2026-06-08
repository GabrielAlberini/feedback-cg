"use client"

import { useState } from "react"
import { Copy, Check, Download } from "lucide-react"
import { Button } from "@/components/ui/button"

interface FeedbackOutputProps {
  text: string
  trainerName: string
}

export function FeedbackOutput({ text, trainerName }: FeedbackOutputProps) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function download() {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `feedback-${trainerName.replace(/\s+/g, "-").toLowerCase()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={download} className="gap-1.5 bg-transparent">
          <Download className="size-4" />
          Descargar
        </Button>
        <Button size="sm" onClick={copy} className="gap-1.5">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
      <div className="rounded-lg border border-border bg-card p-6">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-card-foreground">{text}</pre>
      </div>
    </div>
  )
}

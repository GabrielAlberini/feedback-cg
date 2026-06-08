"use client"

import { useRef, useState } from "react"
import type { DragEvent } from "react"
import { Upload, FileCheck2, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface FileDropProps {
  label: string
  fileName: string | null
  rowCount?: number
  onFile: (text: string, name: string) => void
  onClear: () => void
}

export function FileDrop({ label, fileName, rowCount, onFile, onClear }: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      onFile(String(reader.result ?? ""), file.name)
    }
    reader.readAsText(file)
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {fileName && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
          >
            <X className="size-3" />
            Quitar
          </button>
        )}
      </div>

      {fileName ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <FileCheck2 className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-card-foreground">{fileName}</p>
            {typeof rowCount === "number" && (
              <p className="text-xs text-muted-foreground">{rowCount} profesores detectados</p>
            )}
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") inputRef.current?.click()
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
            dragging
              ? "border-primary bg-accent/50"
              : "border-border bg-card hover:border-primary/50 hover:bg-muted",
          )}
        >
          <Upload className="size-6 text-muted-foreground" />
          <p className="text-sm text-foreground">
            Arrastrá el CSV o <span className="font-medium text-primary">buscá un archivo</span>
          </p>
          <p className="text-xs text-muted-foreground">Formato Quality Resumen (.csv)</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  )
}

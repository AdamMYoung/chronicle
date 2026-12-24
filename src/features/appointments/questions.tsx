"use client";

import { useState } from "react";
import { ArrowUp, Plus, X } from "lucide-react";
import { useSettingInput } from "@/hooks/use-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatQuestions, parseQuestions } from "./next";

export function useQuestions() {
  const [raw, setRaw] = useSettingInput("reportQuestions");
  return { raw, questions: parseQuestions(raw), save: (list: string[]) => setRaw(formatQuestions(list)) };
}

/** What someone wants from the appointment, most important first. The report uses the same list. */
export function QuestionList() {
  const { questions, save } = useQuestions();
  const [text, setText] = useState("");
  return (
    <div className="grid grid-cols-1 gap-3">
      {questions.length > 0 && (
        <ol className="grid gap-2">
          {questions.map((q, i) => (
            <li key={q} className="flex items-center gap-1 rounded-xl border bg-background py-1 pr-1 pl-3">
              <span className="w-5 shrink-0 text-sm font-semibold text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1 py-2">{q}</span>
              {i > 0 && (
                <Button variant="ghost" className="size-11" aria-label={`Ask sooner: ${q}`} onClick={() => save(questions.map((x, n) => (n === i - 1 ? q : n === i ? questions[i - 1] : x)))}>
                  <ArrowUp />
                </Button>
              )}
              <Button variant="ghost" className="size-11" aria-label={`Remove: ${q}`} onClick={() => save(questions.filter((x) => x !== q))}>
                <X />
              </Button>
            </li>
          ))}
        </ol>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const q = text.trim();
          if (q && !questions.includes(q)) save([...questions, q]);
          setText("");
        }}
      >
        <Input aria-label="Add a question" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Can I be tested for coeliac disease?" className="h-11 text-base" />
        <Button type="submit" variant="outline" className="h-11 px-4" disabled={!text.trim()}>
          <Plus /> Add
        </Button>
      </form>
      {questions.length > 3 && <p className="text-sm text-muted-foreground">Appointments are short. Put the three that matter most at the top.</p>}
    </div>
  );
}

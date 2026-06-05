// components/ai-cards/AIResponseRenderer.tsx
// Merkezi kart seçici — type alanına göre doğru kartı render eder

import { AIResponse } from "@/lib/aiTypes";
import React from "react";
import ChecklistCard from "./ChecklistCard";
import DuaCollectionCard from "./DuaCollectionCard";
import HajjPlanCard from "./HajjPlanCard";
import IslamicComparisonCard from "./IslamicComparisonCard";
import KnowledgeCard from "./KnowledgeCard";
import PrayerGuideCard from "./PrayerGuideCard";

interface Props {
  data: AIResponse;
}

export default function AIResponseRenderer({ data }: Props) {
  switch (data.type) {
    case "prayer_guide":
      return <PrayerGuideCard data={data} />;
    case "dua_collection":
      return <DuaCollectionCard data={data} />;
    case "hajj_plan":
      return <HajjPlanCard data={data} />;
    case "islamic_comparison":
      return <IslamicComparisonCard data={data} />;
    case "checklist":
      return <ChecklistCard data={data} />;
    case "knowledge":
      return <KnowledgeCard data={data} />;
    default:
      return null;
  }
}

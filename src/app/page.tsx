'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home, Brain, ScatterChart, Briefcase, Sparkles,
  TrendingUp, Users, BarChart3, PieChart as PieIcon,
  Activity, Database, Layers, Target, CheckCircle2,
  Star, ChevronDown, Loader2, AlertCircle, Zap,
  ArrowRight, Info, RotateCcw, Send, Shield,
  Server, Monitor, HardDrive, Workflow, UserCircle,
  Package, Eye, Lightbulb, Clock, Sun, Moon,
  Download, ChevronUp, History, TrendingDown,
  ArrowUpRight, ArrowDownRight, CircleDot, FileSpreadsheet,
  Gauge, FileText, GitCompare, X, Bookmark, Trash2, Save, FolderOpen
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger
} from '@/components/ui/tooltip'

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false })

// ─── Types ──────────────────────────────────────────────
interface HomeData {
  metrics: {
    total_respondents: number; total_features: number;
    packaging_influence_rate: number; num_clusters: number;
    best_model: string; best_f1: number; num_packaging_options: number;
  }
  factor_averages: Record<string, number>
  packaging_dist: { influenced: number; not_influenced: number }
  workflow: { step: number; title: string; desc: string }[]
  option_averages: Record<string, number>
}

interface SupervisedData {
  model_comparison: Record<string, Record<string, number>>
  feature_importance: { feature: string; importance: number }[]
  feature_columns: string[]
  target_dist: { influenced: number; not_influenced; influenced_pct: number; not_influenced_pct: number }
  confusion_matrix: { labels: string[]; matrix: number[][] }
  core_features: Record<string, { label: string; min: number; max: number; default: number; options?: Record<string, string> }>
}

interface UnsupervisedData {
  pca_scatter: { x: number[]; y: number[]; cluster: number[]; dbscan: number[] }
  cluster_profiles: Record<string, Record<string, number>>
  cluster_distribution: Record<string, number>
  pca_explained_variance: number[]
  personas: Record<string, { name: string; thai_name: string; summary: string; marketing: string }>
  radar: { labels: string[]; features: string[]; cluster0: number[]; cluster1: number[] }
}

interface BusinessData {
  option_rankings: { option: string; score: number }[]
  top3_counts: Record<string, number>
  variants: Record<string, { options: string[]; style: string; target: string; key_features: string[] }>
  recommendations: { title: string; desc: string; priority: string }[]
  playbook: Record<string, { name: string; timeline: string; actions: string[] }>
}

interface PredictionResult {
  prediction?: number
  prediction_label?: string
  probability_yes?: number
  probability_no?: number
  confidence?: number
  variant_recommendation?: string
  business_insight?: string
  premium_score?: number
  xgboost_prediction?: number
  xgboost_probability_yes?: number
  lr_prediction?: number
  lr_probability_yes?: number
  active_features_count?: number
  total_features_count?: number
  error?: string
}

interface UnsupervisedResult {
  cluster?: number
  pca_x?: number
  pca_y?: number
  persona?: string
  persona_thai?: string
  summary?: string
  marketing?: string
  variant_recommendation?: string
  cluster_distances?: number[]
  error?: string
}

interface FeatureImportanceData {
  feature_importance: { feature: string; importance: number }[]
}

interface PredictionHistoryEntry {
  id: string
  createdAt: string
  prediction: number
  predictionLabel: string
  probabilityYes: number
  probabilityNo: number
  confidence: number
  xgboostProbabilityYes: number
  lrProbabilityYes: number
  variantRecommendation: string
  businessInsight: string
  premiumScore: number
  clusterId: number
  persona: string
  personaThai: string
  personaSummary: string
  featureVector: Record<string, number>
  factorValues: Record<string, number>
  pkgValues: Record<string, number>
  optValues: Record<string, number>
  top3Selected: string[]
  age: string
  gender: string
  marital: string
  meaning: string
  breed: string
  brand: string
  imgPref: string
  pkgVisualScore: number
  pkgTrustScore: number
  factorHealthScore: number
  factorQualityScore: number
  overallPkgSensitivity: number
}

interface PresetEntry {
  id: string
  name: string
  description: string
  factorValues: Record<string, number>
  pkgValues: Record<string, number>
  optValues: Record<string, number>
  top3Selected: string[]
  age: string
  gender: string
  marital: string
  meaning: string
  breed: string
  brand: string
  imgPref: string
  isBuiltin: boolean
  createdAt: string
}

// ─── Color-blind safe palette ───────────────────────────
const CB_EMERALD = '#10b981'
const CB_AMBER = '#f59e0b'
const CB_SLATE = '#64748b'
const CB_TEAL = '#14b8a6'
const CB_ORANGE = '#f97316'
const CB_CYAN = '#06b6d4'

// ─── Plotly Config ──────────────────────────────────────
const plotlyConfig = { responsive: true, displayModeBar: 'hover' as const, modeBarButtonsToRemove: ['lasso2d', 'select2d'] }
const compactMargin = { l: 50, r: 20, t: 30, b: 50 }
const plotlyLayout = (extra: Record<string, unknown> = {}) => ({
  autosize: true, margin: compactMargin,
  paper_bgcolor: 'transparent', plot_bgcolor: 'transparent',
  font: { color: '#64748b', size: 12 },
  height: 340,
  xaxis: { gridcolor: '#e2e8f0', ...((extra.xaxis as Record<string, unknown>) || {}) },
  yaxis: { gridcolor: '#e2e8f0', ...((extra.yaxis as Record<string, unknown>) || {}) },
  ...extra,
})

// ─── Skeleton Loader ────────────────────────────────────
function SkeletonCard() {
  return (
    <Card className="overflow-hidden shadow-sm">
      <CardContent className="p-5">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-8 bg-muted rounded w-1/2" />
          <div className="h-2 bg-muted rounded w-full" />
        </div>
      </CardContent>
    </Card>
  )
}

function SkeletonChart() {
  return (
    <Card className="overflow-hidden shadow-sm">
      <CardHeader className="pb-2 p-5">
        <div className="animate-pulse h-4 bg-muted rounded w-1/3" />
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <div className="animate-pulse space-y-3">
          <div className="h-48 bg-muted rounded" />
          <div className="flex gap-2">
            <div className="h-2 bg-muted rounded w-1/4" />
            <div className="h-2 bg-muted rounded w-1/4" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Chart Card Wrapper ─────────────────────────────────
function ChartCard({ title, icon, children, className = '' }: {
  title: string; icon: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <Card className={`relative overflow-hidden group shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 ${className}`}>
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="absolute inset-0 rounded-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
          background: 'linear-gradient(135deg, rgba(16,185,129,0.1), transparent 50%, rgba(16,185,129,0.05))',
        }}
      />
      <CardHeader className="pb-2 p-5 relative">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            {icon}
            {title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-0 p-5 pt-0 relative">
        <div className="relative w-full">
          {children}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Metric Card (Enhanced) ─────────────────────────────
function MetricCard({ label, value, icon, gradientFrom, accentColor, trend }: {
  label: string; value: string; icon: React.ReactNode;
  gradientFrom: string; accentColor: string; trend?: 'up' | 'down' | 'neutral'
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <Card className={`relative overflow-hidden group shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-300 border-l-4 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 ${accentColor}`}>
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <div className={`rounded-lg p-2.5 bg-gradient-to-br ${gradientFrom}`}>{icon}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold">{value}</p>
                {trend === 'up' && <ArrowUpRight className="size-4 text-emerald-500" />}
                {trend === 'down' && <ArrowDownRight className="size-4 text-red-500" />}
                {trend === 'neutral' && <CircleDot className="size-3 text-muted-foreground" />}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ─── Animated Counter ───────────────────────────────────
function AnimatedCounter({ target, duration = 1000 }: { target: number; duration?: number }) {
  const [current, setCurrent] = useState(0)
  const startTime = useRef<number | null>(null)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    startTime.current = null
    const animate = (timestamp: number) => {
      if (!startTime.current) startTime.current = timestamp
      const progress = Math.min((timestamp - startTime.current) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCurrent(eased * target)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration])

  return <span>{current.toFixed(1)}%</span>
}

// ─── Slider with tick marks & color ─────────────────────
function EnhancedSlider({ value, onValueChange, top10 = false }: {
  value: number; onValueChange: (v: number) => void; top10?: boolean
}) {
  const getTrackColor = (v: number) => {
    if (v <= 2) return 'bg-amber-500'
    if (v <= 3) return 'bg-yellow-500'
    return 'bg-emerald-500'
  }

  return (
    <div className="space-y-1">
      <Slider
        value={[value]}
        min={1} max={5} step={1}
        onValueChange={([v]) => onValueChange(v)}
        className={`${top10 ? '[&_[data-slot=slider-range]]:bg-emerald-500' : `[&_[data-slot=slider-range]]:${getTrackColor(value)}`}`}
      />
      <div className="flex justify-between px-0.5">
        {[1, 2, 3, 4, 5].map(tick => (
          <div key={tick} className="flex flex-col items-center">
            <div className={`w-0.5 h-1.5 rounded-full ${tick === value ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`} />
            {(tick === 1 || tick === 5) && (
              <span className="text-[10px] text-muted-foreground mt-0.5">{tick}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Feature definitions for prediction tab ─────────────
const FACTOR_FEATURES = [
  { key: 'factor_natural_ingredients', label: 'Natural Ingredients Importance', importance: 0.0235, top10: true },
  { key: 'factor_imported_ingredients', label: 'Imported Ingredients Importance', importance: 0.005, top10: false },
  { key: 'factor_tasty', label: 'Taste Importance', importance: 0.008, top10: false },
  { key: 'factor_foreign_product', label: 'Foreign Product Importance', importance: 0.004, top10: false },
  { key: 'factor_brand_fame', label: 'Brand Fame Importance', importance: 0.006, top10: false },
]

const PKG_FEATURES = [
  { key: 'pkg_premium', label: 'Premium Packaging Look', importance: 0.0254, top10: true },
  { key: 'pkg_cat_image', label: 'Cat Image on Package', importance: 0.008, top10: false },
  { key: 'pkg_food_image', label: 'Food/Kibble Image on Package', importance: 0.012, top10: false },
  { key: 'pkg_ingredient_image', label: 'Ingredient Image on Package', importance: 0.0273, top10: true },
  { key: 'pkg_eco_friendly', label: 'Eco-Friendly Package', importance: 0.0175, top10: false },
  { key: 'pkg_origin_symbol', label: 'Origin Symbol on Package', importance: 0.006, top10: false },
  { key: 'pkg_benefit_symbol', label: 'Benefit Symbol on Package', importance: 0.009, top10: false },
  { key: 'pkg_guarantee', label: 'Guarantee/Seal on Package', importance: 0.007, top10: false },
]

const OPT_RATINGS = ['want_buy', 'distinctive', 'premium', 'tasty', 'suits_me']
const OPT_RATING_LABELS: Record<string, string> = {
  want_buy: 'Want to Buy', distinctive: 'Distinctive/Different',
  premium: 'Premium Quality', tasty: 'Tasty Appeal', suits_me: 'Suits Me',
}
const OPTIONS_ORDER = [3, 8, 1, 2, 4, 5, 6, 7, 9, 10]

const AGE_OPTIONS: Record<string, string> = { '1': '18-29', '2': '30-39', '3': '40-49', '4': '50+' }
const GENDER_OPTIONS: Record<string, string> = { 'ชาย': 'Male', 'หญิง': 'Female', 'อื่นๆ': 'Other' }
const MARITAL_OPTIONS: Record<string, string> = {
  'โสด ไม่มีแฟน': 'Single', 'มีแฟนแต่ยังไม่แต่งงาน': 'In a Relationship',
  'แต่งงานแล้ว': 'Married', 'หย่าร้าง/เป็นม่าย': 'Divorced/Widowed',
}
const MEANING_OPTIONS: Record<string, string> = {
  boss: 'Boss', child: 'Child', companion_healing: 'Companion/Healing',
  family: 'Family', friend: 'Friend', other: 'Other', pet: 'Pet',
}
const BREED_OPTIONS: Record<string, string> = {
  american_shorthair: 'American Shorthair', british_shorthair: 'British Shorthair',
  exotic: 'Exotic', mainecoon: 'Maine Coon', mixed_stray: 'Mixed/Stray',
  munchkin: 'Munchkin', other: 'Other', persian: 'Persian',
  ragdoll: 'Ragdoll', scottish_fold: 'Scottish Fold', thai: 'Thai',
}
const BRAND_OPTIONS: Record<string, string> = {
  allwell: 'Allwell', betagro: 'Betagro', buzz: 'Buzz', cheershare: 'Cheershare',
  friskies: 'Friskies', hero_cat: 'Hero Cat', justino: 'Justino', kativa: 'Kativa',
  king_cat: 'King Cat', mekko: 'Mekko', mixed_generic: 'Mixed/Generic',
  monchou: 'Monchou', oliver: 'Oliver', other: 'Other', perfecta: 'Perfecta',
  petheria: 'Petheria', pramy: 'Pramy', projen: 'Projen', purino: 'Purino',
  solid_gold: 'Solid Gold', taste_wild: 'Taste of the Wild', whiskas: 'Whiskas',
  wills: 'Wills', you_o: 'You & O',
}
const IMG_PREF_OPTIONS: Record<string, string> = {
  'ภาพการ์ตูน หรือลายเส้น': 'Cartoon/Line Art',
  'ภาพแมวจริง หรือแมวสมจริง (AI)': 'Realistic/AI Cat',
  'ได้ทั้งสองแบบ หากถูกใจ': 'Both if Appealing',
}

// Feature columns in the exact order from supervised.json
const FEATURE_COLUMNS = [
  'factor_natural_ingredients', 'factor_imported_ingredients', 'factor_tasty', 'factor_foreign_product', 'factor_brand_fame',
  'pkg_premium', 'pkg_cat_image', 'pkg_food_image', 'pkg_ingredient_image', 'pkg_eco_friendly', 'pkg_origin_symbol', 'pkg_benefit_symbol', 'pkg_guarantee',
  ...Array.from({ length: 10 }, (_, i) => OPT_RATINGS.map(r => `opt${i + 1}_${r}`)).flat(),
  'age',
  'img_pref_ภาพการ์ตูน หรือลายเส้น', 'img_pref_ภาพแมวจริง หรือแมวสมจริง (AI)', 'img_pref_ได้ทั้งสองแบบ หากถูกใจ',
  'gender_ชาย', 'gender_หญิง', 'gender_อื่นๆ',
  'marital_มีแฟนแต่ยังไม่แต่งงาน', 'marital_หย่าร้าง/เป็นม่าย', 'marital_แต่งงานแล้ว', 'marital_โสด ไม่มีแฟน',
  'meaning_boss', 'meaning_child', 'meaning_companion_healing', 'meaning_family', 'meaning_friend', 'meaning_other', 'meaning_pet',
  'breed_american_shorthair', 'breed_british_shorthair', 'breed_exotic', 'breed_mainecoon', 'breed_mixed_stray', 'breed_munchkin', 'breed_other', 'breed_persian', 'breed_ragdoll', 'breed_scottish_fold', 'breed_thai',
  'brand_allwell', 'brand_betagro', 'brand_buzz', 'brand_cheershare', 'brand_friskies', 'brand_hero_cat', 'brand_justino', 'brand_kativa', 'brand_king_cat', 'brand_mekko', 'brand_mixed_generic', 'brand_monchou', 'brand_oliver', 'brand_other', 'brand_perfecta', 'brand_petheria', 'brand_pramy', 'brand_projen', 'brand_purino', 'brand_solid_gold', 'brand_taste_wild', 'brand_whiskas', 'brand_wills', 'brand_you_o',
  'top3_opt1', 'top3_opt2', 'top3_opt3', 'top3_opt4', 'top3_opt5', 'top3_opt6', 'top3_opt7', 'top3_opt8', 'top3_opt9', 'top3_opt10',
  'factor_health_score', 'factor_quality_score', 'pkg_visual_score', 'pkg_trust_score',
  ...Array.from({ length: 10 }, (_, i) => `opt${i + 1}_avg`),
  'overall_pkg_sensitivity',
]

// ─── Feature Mapping Data ───────────────────────────────
const FEATURE_MAPPING = [
  { importance: 'HIGH' as const, question: 'How important are natural ingredients?', uiType: 'Likert Slider (1-5)', features: 'factor_natural_ingredients' },
  { importance: 'HIGH' as const, question: 'How important is premium packaging look?', uiType: 'Likert Slider (1-5)', features: 'pkg_premium' },
  { importance: 'HIGH' as const, question: 'How important is ingredient image on package?', uiType: 'Likert Slider (1-5)', features: 'pkg_ingredient_image' },
  { importance: 'HIGH' as const, question: 'How important is eco-friendly packaging?', uiType: 'Likert Slider (1-5)', features: 'pkg_eco_friendly' },
  { importance: 'MEDIUM' as const, question: 'How important are imported ingredients?', uiType: 'Likert Slider (1-5)', features: 'factor_imported_ingredients' },
  { importance: 'MEDIUM' as const, question: 'How important is taste?', uiType: 'Likert Slider (1-5)', features: 'factor_tasty' },
  { importance: 'MEDIUM' as const, question: 'How important is brand fame?', uiType: 'Likert Slider (1-5)', features: 'factor_brand_fame' },
  { importance: 'MEDIUM' as const, question: 'Rate each package option (1-5)', uiType: 'Likert Sliders (5 per option)', features: 'opt1-10_want_buy, distinctive, premium, tasty, suits_me' },
  { importance: 'MEDIUM' as const, question: 'Top 3 package choices', uiType: 'Checkboxes (select 3)', features: 'top3_opt1-10 (binary)' },
  { importance: 'LOW' as const, question: 'What is your gender?', uiType: 'Radio Buttons', features: 'gender_ชาย, gender_หญิง, gender_อื่นๆ (one-hot)' },
  { importance: 'LOW' as const, question: 'What is your age group?', uiType: 'Radio Buttons', features: 'age (ordinal: 1-4)' },
  { importance: 'LOW' as const, question: 'What is your marital status?', uiType: 'Radio Buttons', features: 'marital_* (one-hot, 4 values)' },
  { importance: 'LOW' as const, question: 'What does your cat mean to you?', uiType: 'Radio Buttons', features: 'meaning_* (one-hot, 7 values)' },
  { importance: 'LOW' as const, question: 'What is your cat breed?', uiType: 'Searchable Dropdown', features: 'breed_* (one-hot, 11 values)' },
  { importance: 'LOW' as const, question: 'Current cat food brand?', uiType: 'Searchable Dropdown', features: 'brand_* (one-hot, 23 values)' },
  { importance: 'LOW' as const, question: 'Image style preference?', uiType: 'Radio Buttons', features: 'img_pref_* (one-hot, 3 values)' },
]

// Dataset means for SHAP-like calculations
const DATASET_MEANS: Record<string, number> = {
  pkg_visual_score: 3.17, overall_pkg_sensitivity: 3.17, opt8_avg: 3.17,
  pkg_ingredient_image: 3.13, pkg_premium: 3.22, pkg_eco_friendly: 2.97,
  factor_natural_ingredients: 4.17, opt3_avg: 3.45, pkg_benefit_symbol: 3.04,
  opt7_avg: 3.42, pkg_food_image: 3.05, pkg_cat_image: 2.89,
  factor_tasty: 4.30, factor_imported_ingredients: 3.62,
  factor_brand_fame: 3.65, factor_foreign_product: 3.42,
  pkg_origin_symbol: 2.94, pkg_guarantee: 3.26,
  opt1_avg: 3.12, opt2_avg: 3.28, opt4_avg: 3.05, opt5_avg: 3.01,
  opt6_avg: 3.35, opt9_avg: 2.98, opt10_avg: 3.15,
}

// ─── Prediction Gauge Component ─────────────────────────
function PredictionGauge({ probability, animated }: { probability: number; animated: number }) {
  const gaugeRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (gaugeRef.current) {
      const length = 264
      gaugeRef.current.style.strokeDasharray = `${length}`
      gaugeRef.current.style.strokeDashoffset = `${length}`
      // Trigger animation
      requestAnimationFrame(() => {
        if (gaugeRef.current) {
          gaugeRef.current.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)'
          gaugeRef.current.style.strokeDashoffset = `${length - (animated / 100) * length}`
        }
      })
    }
  }, [animated])

  const gradientId = 'gaugeGradient'
  const glowId = 'gaugeGlow'
  const isHigh = probability > 0.6

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-40 h-40">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={CB_EMERALD} />
              <stop offset="100%" stopColor={CB_AMBER} />
            </linearGradient>
            <filter id={glowId}>
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* Background track */}
          <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="7" className="text-muted/20" />
          {/* Active arc with gradient + glow */}
          <circle
            ref={gaugeRef}
            cx="50" cy="50" r="42"
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            stroke={`url(#${gradientId})`}
            filter={`url(#${glowId})`}
            style={{ strokeDasharray: '264', strokeDashoffset: '264' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold">{animated.toFixed(1)}%</span>
          <span className="text-xs text-muted-foreground mt-0.5">P(Influenced)</span>
          <span className={`text-sm font-bold mt-1 ${isHigh ? 'text-emerald-500' : 'text-amber-500'}`}>
            {isHigh ? 'YES' : 'NO'}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── Mini Gauge for Comparison ──────────────────────────
function MiniPredictionGauge({ probability, label }: { probability: number; label: string }) {
  const pct = probability * 100
  const isHigh = probability > 0.6

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-28">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <defs>
            <linearGradient id={`miniGrad-${label}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={CB_EMERALD} />
              <stop offset="100%" stopColor={CB_AMBER} />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/20" />
          <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" strokeLinecap="round"
            stroke={`url(#miniGrad-${label})`}
            strokeDasharray={`${(pct / 100) * 264} 264`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold">{pct.toFixed(1)}%</span>
          <span className={`text-xs font-bold ${isHigh ? 'text-emerald-500' : 'text-amber-500'}`}>
            {isHigh ? 'YES' : 'NO'}
          </span>
        </div>
      </div>
      <span className="text-xs text-muted-foreground mt-1">{label}</span>
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────
export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('home')

  // Dark mode state
  const [darkMode, setDarkMode] = useState(false)

  // Data states
  const [homeData, setHomeData] = useState<HomeData | null>(null)
  const [supervisedData, setSupervisedData] = useState<SupervisedData | null>(null)
  const [unsupervisedData, setUnsupervisedData] = useState<UnsupervisedData | null>(null)
  const [businessData, setBusinessData] = useState<BusinessData | null>(null)
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceData | null>(null)

  // Prediction states
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null)
  const [unsupervisedResult, setUnsupervisedResult] = useState<UnsupervisedResult | null>(null)
  const [predicting, setPredicting] = useState(false)
  const [predictionHistory, setPredictionHistory] = useState<PredictionHistoryEntry[]>([])
  const [presets, setPresets] = useState<PresetEntry[]>([])
  const [showMapping, setShowMapping] = useState(false)
  const [showPresets, setShowPresets] = useState(false)
  const [animatedProb, setAnimatedProb] = useState(0)
  const [presetName, setPresetName] = useState('')
  const [showSaveDialog, setShowSaveDialog] = useState(false)

  // Comparison mode states
  const [comparisonMode, setComparisonMode] = useState(false)
  const [savedResult, setSavedResult] = useState<PredictionResult | null>(null)
  const [savedUnsupervisedResult, setSavedUnsupervisedResult] = useState<UnsupervisedResult | null>(null)
  const [savedFeatureVector, setSavedFeatureVector] = useState<Record<string, number> | null>(null)

  // Feature input states
  const [factorValues, setFactorValues] = useState<Record<string, number>>(() => {
    const vals: Record<string, number> = {}
    FACTOR_FEATURES.forEach(f => vals[f.key] = 3)
    return vals
  })
  const [pkgValues, setPkgValues] = useState<Record<string, number>>(() => {
    const vals: Record<string, number> = {}
    PKG_FEATURES.forEach(f => vals[f.key] = 3)
    return vals
  })
  const [optValues, setOptValues] = useState<Record<string, number>>(() => {
    const vals: Record<string, number> = {}
    for (let i = 1; i <= 10; i++) {
      OPT_RATINGS.forEach(r => vals[`opt${i}_${r}`] = 3)
    }
    return vals
  })
  const [top3Selected, setTop3Selected] = useState<string[]>([])
  const [age, setAge] = useState('1')
  const [gender, setGender] = useState('หญิง')
  const [marital, setMarital] = useState('โสด ไม่มีแฟน')
  const [meaning, setMeaning] = useState('child')
  const [breed, setBreed] = useState('thai')
  const [brand, setBrand] = useState('king_cat')
  const [imgPref, setImgPref] = useState('ได้ทั้งสองแบบ หากถูกใจ')

  // ─── Dark mode implementation ──────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem('dashboard-dark-mode')
    if (stored !== null) {
      setDarkMode(stored === 'true')
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true)
    }
  }, [])

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('dashboard-dark-mode', String(darkMode))
  }, [darkMode])

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => !prev)
  }, [])

  // Fetch data on mount
  const fetchData = useCallback(() => {
    fetch('/api/data/home').then(r => r.json()).then(setHomeData).catch(console.error)
    fetch('/api/data/supervised').then(r => r.json()).then(setSupervisedData).catch(console.error)
    fetch('/api/data/unsupervised').then(r => r.json()).then(setUnsupervisedData).catch(console.error)
    fetch('/api/data/business').then(r => r.json()).then(setBusinessData).catch(console.error)
    fetch('/api/feature-importance').then(r => r.json()).then(setFeatureImportance).catch(console.error)
  }, [])

  // Fetch prediction history from DB
  const fetchHistory = useCallback(() => {
    fetch('/api/predictions').then(r => r.json()).then(data => {
      if (Array.isArray(data)) setPredictionHistory(data)
    }).catch(console.error)
  }, [])

  // Fetch presets from DB
  const fetchPresets = useCallback(() => {
    fetch('/api/presets').then(r => r.json()).then(data => {
      if (Array.isArray(data)) setPresets(data)
    }).catch(console.error)
  }, [])

  useEffect(() => { fetchData(); fetchHistory(); fetchPresets() }, [fetchData, fetchHistory, fetchPresets])

  // Animated count-up for probability
  useEffect(() => {
    if (predictionResult?.probability_yes !== undefined) {
      const target = predictionResult.probability_yes * 100
      const duration = 1200
      const startTime = performance.now()
      const animate = (now: number) => {
        const elapsed = now - startTime
        const progress = Math.min(elapsed / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        setAnimatedProb(eased * target)
        if (progress < 1) requestAnimationFrame(animate)
      }
      requestAnimationFrame(animate)
    }
  }, [predictionResult])

  // ─── Live Engineered Features Preview ──────────────────
  const engineeredFeatures = useMemo(() => {
    const pkgVisual = (pkgValues.pkg_premium + pkgValues.pkg_cat_image + pkgValues.pkg_food_image + pkgValues.pkg_ingredient_image) / 4
    const pkgTrust = (pkgValues.pkg_eco_friendly + pkgValues.pkg_origin_symbol + pkgValues.pkg_benefit_symbol + pkgValues.pkg_guarantee) / 4
    const factorHealth = (factorValues.factor_natural_ingredients + factorValues.factor_imported_ingredients) / 2
    const factorQuality = (factorValues.factor_tasty + factorValues.factor_brand_fame) / 2
    const overallPkg = PKG_FEATURES.reduce((s, f) => s + pkgValues[f.key], 0) / 8

    const optAvgs: Record<string, number> = {}
    for (let i = 1; i <= 10; i++) {
      optAvgs[`opt${i}`] = OPT_RATINGS.reduce((s, r) => s + (optValues[`opt${i}_${r}`] ?? 3), 0) / 5
    }

    return { pkgVisual, pkgTrust, factorHealth, factorQuality, overallPkg, optAvgs }
  }, [factorValues, pkgValues, optValues])

  // ─── Build 141-feature vector ────────────────────────
  const buildFeatureVector = useCallback((): Record<string, number> => {
    const vec: Record<string, number> = {}

    // 1. Direct Likert features
    Object.entries(factorValues).forEach(([k, v]) => vec[k] = v)
    Object.entries(pkgValues).forEach(([k, v]) => vec[k] = v)
    Object.entries(optValues).forEach(([k, v]) => vec[k] = v)

    // 2. Age
    vec['age'] = parseInt(age)

    // 3. One-hot: img_pref
    Object.keys(IMG_PREF_OPTIONS).forEach(k => {
      vec[`img_pref_${k}`] = k === imgPref ? 1 : 0
    })

    // 4. One-hot: gender
    Object.keys(GENDER_OPTIONS).forEach(k => {
      vec[`gender_${k}`] = k === gender ? 1 : 0
    })

    // 5. One-hot: marital
    Object.keys(MARITAL_OPTIONS).forEach(k => {
      vec[`marital_${k}`] = k === marital ? 1 : 0
    })

    // 6. One-hot: meaning
    Object.keys(MEANING_OPTIONS).forEach(k => {
      vec[`meaning_${k}`] = k === meaning ? 1 : 0
    })

    // 7. One-hot: breed
    Object.keys(BREED_OPTIONS).forEach(k => {
      vec[`breed_${k}`] = k === breed ? 1 : 0
    })

    // 8. One-hot: brand
    Object.keys(BRAND_OPTIONS).forEach(k => {
      vec[`brand_${k}`] = k === brand ? 1 : 0
    })

    // 9. top3 binary
    for (let i = 1; i <= 10; i++) {
      vec[`top3_opt${i}`] = top3Selected.includes(`opt${i}`) ? 1 : 0
    }

    // 10. Engineered features
    vec['factor_health_score'] = (vec['factor_natural_ingredients'] + vec['factor_imported_ingredients']) / 2
    vec['factor_quality_score'] = (vec['factor_tasty'] + vec['factor_brand_fame']) / 2
    vec['pkg_visual_score'] = (vec['pkg_premium'] + vec['pkg_cat_image'] + vec['pkg_food_image'] + vec['pkg_ingredient_image']) / 4
    vec['pkg_trust_score'] = (vec['pkg_eco_friendly'] + vec['pkg_origin_symbol'] + vec['pkg_benefit_symbol'] + vec['pkg_guarantee']) / 4

    for (let i = 1; i <= 10; i++) {
      vec[`opt${i}_avg`] = OPT_RATINGS.reduce((s, r) => s + vec[`opt${i}_${r}`], 0) / 5
    }

    vec['overall_pkg_sensitivity'] = PKG_FEATURES.reduce((s, f) => s + vec[f.key], 0) / 8

    // Build ordered vector
    const ordered: Record<string, number> = {}
    FEATURE_COLUMNS.forEach(col => {
      if (col in vec) {
        ordered[col] = vec[col]
      } else {
        ordered[col] = 0
      }
    })

    return ordered
  }, [factorValues, pkgValues, optValues, age, gender, marital, meaning, breed, brand, imgPref, top3Selected])

  // ─── Handle prediction ───────────────────────────────
  const handlePredict = useCallback(async () => {
    setPredicting(true)
    setPredictionResult(null)
    setUnsupervisedResult(null)
    try {
      const featureVector = buildFeatureVector()
      const [supRes, unsupRes] = await Promise.all([
        fetch('/api/predict/supervised', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(featureVector),
        }),
        fetch('/api/predict/unsupervised', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(featureVector),
        }),
      ])
      const supData = await supRes.json()
      const unsupData = await unsupRes.json()
      setPredictionResult(supData)
      setUnsupervisedResult(unsupData)

      // Save to database
      if (!supData.error) {
        try {
          await fetch('/api/predictions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prediction: supData.prediction ?? 0,
              predictionLabel: supData.prediction_label ?? '',
              probabilityYes: supData.probability_yes ?? 0,
              probabilityNo: supData.probability_no ?? 0,
              confidence: supData.confidence ?? 0,
              xgboostProbabilityYes: supData.xgboost_probability_yes ?? 0,
              lrProbabilityYes: supData.lr_probability_yes ?? 0,
              variantRecommendation: supData.variant_recommendation ?? '',
              businessInsight: supData.business_insight ?? '',
              premiumScore: supData.premium_score ?? 0,
              clusterId: unsupData.cluster ?? -1,
              persona: unsupData.persona ?? '',
              personaThai: unsupData.persona_thai ?? '',
              personaSummary: unsupData.summary ?? '',
              factorValues: { ...factorValues },
              pkgValues: { ...pkgValues },
              optValues: { ...optValues },
              top3Selected: [...top3Selected],
              age, gender, marital, meaning, breed, brand, imgPref,
              featureVector,
              pkgVisualScore: engineeredFeatures.pkgVisual,
              pkgTrustScore: engineeredFeatures.pkgTrust,
              factorHealthScore: engineeredFeatures.factorHealth,
              factorQualityScore: engineeredFeatures.factorQuality,
              overallPkgSensitivity: engineeredFeatures.overallPkg,
            }),
          })
          // Refresh history from DB
          fetchHistory()
        } catch (err) {
          console.error('Failed to save prediction to DB:', err)
        }
      }
    } catch {
      setPredictionResult({ error: 'Prediction failed. Please try again.' })
    } finally {
      setPredicting(false)
    }
  }, [buildFeatureVector, factorValues, pkgValues, optValues, top3Selected, age, gender, marital, meaning, breed, imgPref, engineeredFeatures, fetchHistory])

  // ─── Restore from history ────────────────────────────
  const restoreFromHistory = useCallback((entry: PredictionHistoryEntry) => {
    setFactorValues(entry.factorValues)
    setPkgValues(entry.pkgValues)
    setOptValues(entry.optValues)
    setTop3Selected(entry.top3Selected)
    setAge(entry.age)
    setGender(entry.gender)
    setMarital(entry.marital)
    setMeaning(entry.meaning)
    setBreed(entry.breed)
    setBrand(entry.brand)
    setImgPref(entry.imgPref)
    setPredictionResult(null)
    setUnsupervisedResult(null)
  }, [])

  // ─── Delete a history entry ───────────────────────────
  const deleteHistoryEntry = useCallback((id: string) => {
    fetch(`/api/predictions/${id}`, { method: 'DELETE' })
      .then(() => fetchHistory())
      .catch(console.error)
  }, [fetchHistory])

  // ─── Clear all history ────────────────────────────────
  const clearAllHistory = useCallback(() => {
    fetch('/api/predictions', { method: 'DELETE' })
      .then(() => setPredictionHistory([]))
      .catch(console.error)
  }, [])

  // ─── Save as Preset ─────────────────────────────────
  const saveAsPreset = useCallback(() => {
    if (!presetName.trim()) return
    fetch('/api/presets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: presetName.trim(),
        factorValues: { ...factorValues },
        pkgValues: { ...pkgValues },
        optValues: { ...optValues },
        top3Selected: [...top3Selected],
        age, gender, marital, meaning, breed, brand, imgPref,
      }),
    }).then(() => {
      setPresetName('')
      setShowSaveDialog(false)
      fetchPresets()
    }).catch(console.error)
  }, [presetName, factorValues, pkgValues, optValues, top3Selected, age, gender, marital, meaning, breed, brand, imgPref, fetchPresets])

  // ─── Load a Preset ──────────────────────────────────
  const loadPreset = useCallback((preset: PresetEntry) => {
    setFactorValues(preset.factorValues)
    setPkgValues(preset.pkgValues)
    setOptValues(preset.optValues)
    setTop3Selected(preset.top3Selected)
    setAge(preset.age)
    setGender(preset.gender)
    setMarital(preset.marital)
    setMeaning(preset.meaning)
    setBreed(preset.breed)
    setBrand(preset.brand)
    setImgPref(preset.imgPref)
    setPredictionResult(null)
    setUnsupervisedResult(null)
    setShowPresets(false)
  }, [])

  // ─── Delete a Preset ────────────────────────────────
  const deletePreset = useCallback((id: string) => {
    fetch(`/api/presets/${id}`, { method: 'DELETE' })
      .then(() => fetchPresets())
      .catch(console.error)
  }, [fetchPresets])

  // ─── Download report as JSON ──────────────────────────
  const downloadReport = useCallback(() => {
    if (!predictionResult || predictionResult.error) return
    const featureVector = buildFeatureVector()
    const report = {
      timestamp: new Date().toISOString(),
      prediction: predictionResult.prediction,
      prediction_label: predictionResult.prediction_label,
      probability_yes: predictionResult.probability_yes,
      probability_no: predictionResult.probability_no,
      xgboost_probability_yes: predictionResult.xgboost_probability_yes,
      lr_probability_yes: predictionResult.lr_probability_yes,
      variant_recommendation: predictionResult.variant_recommendation,
      business_insight: predictionResult.business_insight,
      engineered_features: engineeredFeatures,
      feature_vector: featureVector,
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `prediction-report-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [predictionResult, buildFeatureVector, engineeredFeatures])

  // ─── Export to CSV ────────────────────────────────────
  const exportCSV = useCallback(() => {
    if (!predictionResult || predictionResult.error) return
    const featureVector = buildFeatureVector()
    const headers = ['Feature', 'Value']
    const rows = Object.entries(featureVector).map(([k, v]) => `${k},${v}`)
    const metaRows = [
      `\nPrediction,${predictionResult.prediction}`,
      `Prediction Label,${predictionResult.prediction_label}`,
      `Probability Yes,${predictionResult.probability_yes}`,
      `Probability No,${predictionResult.probability_no}`,
      `RF Confidence,${predictionResult.confidence}`,
      `XGBoost P(Yes),${predictionResult.xgboost_probability_yes}`,
      `LR P(Yes),${predictionResult.lr_probability_yes}`,
      `Variant Recommendation,${predictionResult.variant_recommendation}`,
    ]
    const csvContent = [headers.join(','), ...rows, ...metaRows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `prediction-report-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [predictionResult, buildFeatureVector])

  // ─── NEW: Download text report ─────────────────────────
  const downloadTextReport = useCallback(() => {
    if (!predictionResult || predictionResult.error) return
    const featureVector = buildFeatureVector()
    const top5Contributions = featureImportance
      ? featureImportance.feature_importance.slice(0, 5).map(f => {
          const userVal = featureVector[f.feature] ?? 0
          const meanVal = DATASET_MEANS[f.feature] ?? 3.0
          return `  ${f.feature}: importance=${f.importance.toFixed(4)}, your_value=${userVal.toFixed(2)}, mean=${meanVal.toFixed(2)}`
        })
      : []

    const report = [
      '═══════════════════════════════════════════════════════════',
      '  CAT FOOD PACKAGING AI - PREDICTION REPORT',
      '═══════════════════════════════════════════════════════════',
      '',
      `Timestamp: ${new Date().toISOString()}`,
      '',
      '─── PREDICTION ───────────────────────────────────────────',
      `Label: ${predictionResult.prediction_label}`,
      `P(Influenced): ${((predictionResult.probability_yes ?? 0) * 100).toFixed(1)}%`,
      `P(Not Influenced): ${((predictionResult.probability_no ?? 0) * 100).toFixed(1)}%`,
      '',
      '─── MODEL PROBABILITIES ──────────────────────────────────',
      `Random Forest:  ${((predictionResult.probability_yes ?? 0) * 100).toFixed(1)}%`,
      `XGBoost:        ${((predictionResult.xgboost_probability_yes ?? 0) * 100).toFixed(1)}%`,
      `Logistic Reg:   ${((predictionResult.lr_probability_yes ?? 0) * 100).toFixed(1)}%`,
      '',
      '─── BUSINESS INSIGHT ─────────────────────────────────────',
      `${predictionResult.business_insight}`,
      '',
      '─── VARIANT RECOMMENDATION ───────────────────────────────',
      `${predictionResult.variant_recommendation}`,
      '',
      '─── CLUSTER ASSIGNMENT ───────────────────────────────────',
      unsupervisedResult ? `Cluster: ${unsupervisedResult.cluster}, Persona: ${unsupervisedResult.persona}` : 'N/A',
      '',
      '─── TOP 5 FEATURE CONTRIBUTIONS ──────────────────────────',
      ...top5Contributions,
      '',
      '═══════════════════════════════════════════════════════════',
      '  Generated by Cat Food Packaging AI Dashboard v3.0',
      '═══════════════════════════════════════════════════════════',
    ].join('\n')

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `prediction-report-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }, [predictionResult, unsupervisedResult, buildFeatureVector, featureImportance])

  // ─── NEW: Comparison mode handlers ─────────────────────
  const handleCompare = useCallback(() => {
    if (!predictionResult || predictionResult.error) return
    setSavedResult(predictionResult)
    setSavedUnsupervisedResult(unsupervisedResult)
    setSavedFeatureVector(buildFeatureVector())
    setPredictionResult(null)
    setUnsupervisedResult(null)
    setComparisonMode(true)
  }, [predictionResult, unsupervisedResult, buildFeatureVector])

  const clearComparison = useCallback(() => {
    setComparisonMode(false)
    setSavedResult(null)
    setSavedUnsupervisedResult(null)
    setSavedFeatureVector(null)
  }, [])

  // ─── Max influence preset ─────────────────────────────
  const applyMaxPreset = useCallback(() => {
    setFactorValues({
      factor_natural_ingredients: 5, factor_imported_ingredients: 4,
      factor_tasty: 5, factor_foreign_product: 4, factor_brand_fame: 5,
    })
    setPkgValues({
      pkg_premium: 5, pkg_cat_image: 5, pkg_food_image: 4, pkg_ingredient_image: 4,
      pkg_eco_friendly: 4, pkg_origin_symbol: 4, pkg_benefit_symbol: 5, pkg_guarantee: 4,
    })
    setOptValues({
      opt1_want_buy: 3, opt1_distinctive: 4, opt1_premium: 3, opt1_tasty: 3, opt1_suits_me: 3,
      opt2_want_buy: 4, opt2_distinctive: 4, opt2_premium: 4, opt2_tasty: 4, opt2_suits_me: 3,
      opt3_want_buy: 5, opt3_distinctive: 5, opt3_premium: 5, opt3_tasty: 4, opt3_suits_me: 5,
      opt4_want_buy: 4, opt4_distinctive: 4, opt4_premium: 3, opt4_tasty: 3, opt4_suits_me: 3,
      opt5_want_buy: 4, opt5_distinctive: 4, opt5_premium: 3, opt5_tasty: 3, opt5_suits_me: 3,
      opt6_want_buy: 4, opt6_distinctive: 4, opt6_premium: 4, opt6_tasty: 4, opt6_suits_me: 4,
      opt7_want_buy: 5, opt7_distinctive: 5, opt7_premium: 5, opt7_tasty: 5, opt7_suits_me: 5,
      opt8_want_buy: 4, opt8_distinctive: 3, opt8_premium: 3, opt8_tasty: 3, opt8_suits_me: 3,
      opt9_want_buy: 3, opt9_distinctive: 4, opt9_premium: 3, opt9_tasty: 3, opt9_suits_me: 3,
      opt10_want_buy: 3, opt10_distinctive: 4, opt10_premium: 4, opt10_tasty: 3, opt10_suits_me: 3,
    })
    setTop3Selected(['opt2', 'opt6', 'opt7'])
    setAge('2')
    setGender('หญิง')
    setMarital('มีแฟนแต่ยังไม่แต่งงาน')
    setMeaning('child')
    setBreed('scottish_fold')
    setBrand('king_cat')
    setImgPref('ได้ทั้งสองแบบ หากถูกใจ')
  }, [])

  // ─── Min influence preset ─────────────────────────────
  const applyMinPreset = useCallback(() => {
    setFactorValues({
      factor_natural_ingredients: 1, factor_imported_ingredients: 1,
      factor_tasty: 2, factor_foreign_product: 1, factor_brand_fame: 1,
    })
    setPkgValues({
      pkg_premium: 1, pkg_cat_image: 1, pkg_food_image: 1, pkg_ingredient_image: 1,
      pkg_eco_friendly: 1, pkg_origin_symbol: 1, pkg_benefit_symbol: 1, pkg_guarantee: 1,
    })
    setOptValues({
      opt1_want_buy: 1, opt1_distinctive: 1, opt1_premium: 1, opt1_tasty: 1, opt1_suits_me: 1,
      opt2_want_buy: 1, opt2_distinctive: 1, opt2_premium: 1, opt2_tasty: 1, opt2_suits_me: 1,
      opt3_want_buy: 1, opt3_distinctive: 1, opt3_premium: 1, opt3_tasty: 2, opt3_suits_me: 1,
      opt4_want_buy: 1, opt4_distinctive: 1, opt4_premium: 1, opt4_tasty: 1, opt4_suits_me: 1,
      opt5_want_buy: 1, opt5_distinctive: 1, opt5_premium: 1, opt5_tasty: 1, opt5_suits_me: 1,
      opt6_want_buy: 1, opt6_distinctive: 1, opt6_premium: 1, opt6_tasty: 1, opt6_suits_me: 1,
      opt7_want_buy: 1, opt7_distinctive: 1, opt7_premium: 1, opt7_tasty: 1, opt7_suits_me: 1,
      opt8_want_buy: 1, opt8_distinctive: 2, opt8_premium: 1, opt8_tasty: 1, opt8_suits_me: 1,
      opt9_want_buy: 1, opt9_distinctive: 1, opt9_premium: 1, opt9_tasty: 1, opt9_suits_me: 1,
      opt10_want_buy: 1, opt10_distinctive: 1, opt10_premium: 1, opt10_tasty: 1, opt10_suits_me: 1,
    })
    setTop3Selected(['opt1', 'opt4', 'opt9'])
    setAge('1')
    setGender('ชาย')
    setMarital('โสด ไม่มีแฟน')
    setMeaning('other')
    setBreed('mixed_stray')
    setBrand('mixed_generic')
    setImgPref('ภาพการ์ตูน หรือลายเส้น')
  }, [])

  // ─── Reset inputs ────────────────────────────────────
  const resetInputs = useCallback(() => {
    const defFactor: Record<string, number> = {}
    FACTOR_FEATURES.forEach(f => defFactor[f.key] = 3)
    setFactorValues(defFactor)

    const defPkg: Record<string, number> = {}
    PKG_FEATURES.forEach(f => defPkg[f.key] = 3)
    setPkgValues(defPkg)

    const defOpt: Record<string, number> = {}
    for (let i = 1; i <= 10; i++) {
      OPT_RATINGS.forEach(r => defOpt[`opt${i}_${r}`] = 3)
    }
    setOptValues(defOpt)

    setTop3Selected([])
    setAge('1')
    setGender('หญิง')
    setMarital('โสด ไม่มีแฟน')
    setMeaning('child')
    setBreed('thai')
    setBrand('king_cat')
    setImgPref('ได้ทั้งสองแบบ หากถูกใจ')
    setPredictionResult(null)
    setUnsupervisedResult(null)
  }, [])

  // Toggle top3
  const toggleTop3 = useCallback((opt: string) => {
    setTop3Selected(prev => {
      if (prev.includes(opt)) return prev.filter(o => o !== opt)
      if (prev.length >= 3) return prev
      return [...prev, opt]
    })
  }, [])

  // ─── Sensitivity analysis helper ──────────────────────
  const sensitivityAnalysis = useMemo(() => {
    if (!featureImportance) return []
    const topFeatures = featureImportance.feature_importance.slice(0, 10)
    const vec = buildFeatureVector()
    return topFeatures.map(f => ({
      feature: f.feature.replace(/_/g, ' '),
      rawFeature: f.feature,
      importance: f.importance,
      userValue: vec[f.feature] ?? 0,
      meanValue: DATASET_MEANS[f.feature] ?? 3.0,
    })).sort((a, b) => b.importance - a.importance).slice(0, 5)
  }, [featureImportance, buildFeatureVector])

  // ─── SHAP-like feature contributions ───────────────────
  const featureContributions = useMemo(() => {
    if (!featureImportance) return []
    const vec = buildFeatureVector()
    const topFeatures = featureImportance.feature_importance.slice(0, 10)
    return topFeatures.map(f => {
      const userVal = vec[f.feature] ?? 0
      const meanVal = DATASET_MEANS[f.feature] ?? 3.0
      const diff = userVal - meanVal
      const contribution = f.importance * diff
      return {
        feature: f.feature.replace(/_/g, ' '),
        rawFeature: f.feature,
        importance: f.importance,
        userValue: userVal,
        meanValue: meanVal,
        contribution,
        direction: diff > 0 ? ('influenced' as const) : ('not_influenced' as const),
      }
    }).sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
  }, [featureImportance, buildFeatureVector])

  const maxAbsContribution = useMemo(() => {
    if (featureContributions.length === 0) return 1
    return Math.max(...featureContributions.map(c => Math.abs(c.contribution)), 0.001)
  }, [featureContributions])

  // ─── RENDER: Home Tab ────────────────────────────────
  const renderHomeTab = () => {
    if (!homeData) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonChart /><SkeletonChart />
          </div>
        </div>
      )
    }
    const { metrics, factor_averages, packaging_dist, workflow, option_averages } = homeData

    return (
      <div className="space-y-6">
        {/* Metric cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          <MetricCard label="Total Respondents" value={metrics.total_respondents.toString()} icon={<Users className="size-5" />} gradientFrom="from-emerald-500/20 to-emerald-600/5" accentColor="border-l-emerald-500" trend="up" />
          <MetricCard label="Total Features" value={metrics.total_features.toString()} icon={<Database className="size-5" />} gradientFrom="from-orange-500/20 to-orange-600/5" accentColor="border-l-orange-500" trend="neutral" />
          <MetricCard label="Packaging Influence" value={`${metrics.packaging_influence_rate.toFixed(1)}%`} icon={<Package className="size-5" />} gradientFrom="from-violet-500/20 to-violet-600/5" accentColor="border-l-violet-500" trend="up" />
          <MetricCard label="Clusters Found" value={metrics.num_clusters.toString()} icon={<Layers className="size-5" />} gradientFrom="from-cyan-500/20 to-cyan-600/5" accentColor="border-l-cyan-500" trend="neutral" />
          <MetricCard label="Best Model" value={`${metrics.best_model}`} icon={<Target className="size-5" />} gradientFrom="from-rose-500/20 to-rose-600/5" accentColor="border-l-rose-500" trend="up" />
        </div>

        {/* NEW: Quick Stats Bar */}
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl p-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">Packaging influence rate:</span>
              <div className="flex items-center gap-2 flex-1 min-w-0 max-w-xs">
                <Progress value={metrics.packaging_influence_rate} max={100} className="h-2 flex-1" />
                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{metrics.packaging_influence_rate.toFixed(1)}%</span>
              </div>
            </div>
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">Best model accuracy:</span>
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Random Forest 81.4%</span>
            </div>
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">Survey coverage:</span>
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{metrics.total_respondents} respondents, {metrics.total_features} features</span>
            </div>
          </div>
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Factor Averages" icon={<BarChart3 className="size-4" />}>
            <Plot
              data={[{
                x: Object.keys(factor_averages).map(k => k.replace('factor_', '').replace(/_/g, ' ')),
                y: Object.values(factor_averages),
                type: 'bar',
                text: Object.values(factor_averages).map(v => v.toFixed(2)),
                textposition: 'auto' as const,
                marker: { color: [CB_EMERALD, CB_AMBER, CB_ORANGE, CB_TEAL, CB_CYAN] },
              }]}
              layout={plotlyLayout({
                yaxis: { range: [0, 5], title: 'Average Score' },
                xaxis: { tickangle: -25, title: 'Factor' },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>

          <ChartCard title="Packaging Influence Distribution" icon={<PieIcon className="size-4" />}>
            <Plot
              data={[{
                labels: ['Influenced', 'Not Influenced'],
                values: [packaging_dist.influenced, packaging_dist.not_influenced],
                type: 'pie',
                marker: { colors: [CB_EMERALD, CB_AMBER] },
                hole: 0.45,
                textinfo: 'label+percent',
                showlegend: true,
              }]}
              layout={plotlyLayout({ showlegend: true, legend: { orientation: 'h', y: -0.1 } })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Option Averages" icon={<Activity className="size-4" />}>
            <Plot
              data={[{
                x: Object.keys(option_averages),
                y: Object.values(option_averages),
                type: 'bar',
                text: Object.values(option_averages).map(v => v.toFixed(2)),
                textposition: 'auto' as const,
                marker: { color: Object.values(option_averages).map(v => v > 3.5 ? CB_EMERALD : v > 3 ? CB_AMBER : CB_SLATE) },
              }]}
              layout={plotlyLayout({
                yaxis: { range: [0, 5], title: 'Average Score' },
                xaxis: { title: 'Package Option' },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>

          {/* ML Workflow */}
          <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2 p-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Zap className="size-4" /> ML Workflow
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 p-5">
              <div className="space-y-4">
                {workflow.map((step, i) => (
                  <motion.div
                    key={step.step}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3"
                  >
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500/20 to-emerald-600/5 text-emerald-500 flex items-center justify-center text-sm font-bold">
                      {step.step}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{step.title}</p>
                      <p className="text-xs text-muted-foreground">{step.desc}</p>
                    </div>
                    {i < workflow.length - 1 && (
                      <ArrowRight className="size-4 text-muted-foreground flex-shrink-0 mt-2 hidden sm:block" />
                    )}
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* System Architecture Diagram */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Workflow className="size-4" /> System Architecture
            </CardTitle>
            <CardDescription>End-to-End AI Marketing System Pipeline</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 items-stretch">
              {/* Layer 1: Data Source */}
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700/50 dark:to-slate-700/30 border border-slate-200 dark:border-slate-600">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-slate-500/20 to-slate-600/5 flex items-center justify-center">
                  <HardDrive className="size-5 text-slate-600 dark:text-slate-300" />
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Data Source</span>
                <div className="space-y-1 w-full">
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Survey Data</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">148 Respondents</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">141 Features</div>
                </div>
              </div>
              {/* Arrow */}
              <div className="hidden lg:flex items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500" />
              </div>
              <div className="flex lg:hidden items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500 rotate-90" />
              </div>
              {/* Layer 2: ML Processing */}
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-900/10 border border-emerald-200 dark:border-emerald-800/40">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500/20 to-emerald-600/5 flex items-center justify-center">
                  <Brain className="size-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">ML Pipeline</span>
                <div className="space-y-1 w-full">
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Data Preprocessing</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Feature Engineering</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Model Training</div>
                </div>
              </div>
              {/* Arrow */}
              <div className="hidden lg:flex items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500" />
              </div>
              <div className="flex lg:hidden items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500 rotate-90" />
              </div>
              {/* Layer 3: Backend */}
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/30 dark:to-amber-900/10 border border-amber-200 dark:border-amber-800/40">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/20 to-amber-600/5 flex items-center justify-center">
                  <Server className="size-5 text-amber-600 dark:text-amber-400" />
                </div>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300">Backend API</span>
                <div className="space-y-1 w-full">
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Python ML Service</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Next.js API Routes</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">SQLite Database</div>
                </div>
              </div>
              {/* Arrow */}
              <div className="hidden lg:flex items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500" />
              </div>
              <div className="flex lg:hidden items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500 rotate-90" />
              </div>
              {/* Layer 4: Frontend */}
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br from-violet-50 to-violet-100 dark:from-violet-900/30 dark:to-violet-900/10 border border-violet-200 dark:border-violet-800/40">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500/20 to-violet-600/5 flex items-center justify-center">
                  <Monitor className="size-5 text-violet-600 dark:text-violet-400" />
                </div>
                <span className="text-xs font-bold text-violet-700 dark:text-violet-300">Dashboard</span>
                <div className="space-y-1 w-full">
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Next.js 16 / React</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Plotly Charts</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Tailwind CSS</div>
                </div>
              </div>
              {/* Arrow */}
              <div className="hidden lg:flex items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500" />
              </div>
              <div className="flex lg:hidden items-center justify-center">
                <ArrowRight className="size-5 text-emerald-500 rotate-90" />
              </div>
              {/* Layer 5: Output */}
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br from-rose-50 to-rose-100 dark:from-rose-900/30 dark:to-rose-900/10 border border-rose-200 dark:border-rose-800/40">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-rose-500/20 to-rose-600/5 flex items-center justify-center">
                  <Eye className="size-5 text-rose-600 dark:text-rose-400" />
                </div>
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300">Business Output</span>
                <div className="space-y-1 w-full">
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Predictions</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Customer Personas</div>
                  <div className="text-[10px] bg-white dark:bg-slate-600 rounded px-2 py-1 text-center border dark:border-slate-500">Strategy Insights</div>
                </div>
              </div>
            </div>

            {/* Tech Stack Bar */}
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              <Badge variant="outline" className="text-[9px] gap-1"><Database className="size-2.5" /> SQLite</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><Server className="size-2.5" /> Python</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><Server className="size-2.5" /> Next.js API</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><Monitor className="size-2.5" /> React 19</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><BarChart3 className="size-2.5" /> Plotly.js</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><Brain className="size-2.5" /> scikit-learn</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><Brain className="size-2.5" /> XGBoost</Badge>
              <Badge variant="outline" className="text-[9px] gap-1"><Workflow className="size-2.5" /> Prisma ORM</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Team Structure & Responsibilities */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <UserCircle className="size-4" /> Team Structure &amp; Responsibilities
            </CardTitle>
            <CardDescription>AI &amp; Data Analytics Unit — Member Roles and Page Ownership</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { role: 'Business Analyst', icon: <Briefcase className="size-4" />, color: 'emerald', desc: 'Business understanding, problem statement, market analysis', pages: ['Home', 'Business'] },
                { role: 'Data Engineer', icon: <Database className="size-4" />, color: 'amber', desc: 'Data cleaning, preprocessing, feature engineering, database', pages: ['Home', 'Prediction'] },
                { role: 'ML Engineer', icon: <Brain className="size-4" />, color: 'violet', desc: 'Model training, evaluation, hyperparameter tuning, deployment', pages: ['Supervised', 'Unsupervised'] },
                { role: 'Backend Developer', icon: <Server className="size-4" />, color: 'rose', desc: 'API routes, Python ML service, database integration', pages: ['Prediction', 'All APIs'] },
                { role: 'Frontend / Dashboard', icon: <Monitor className="size-4" />, color: 'cyan', desc: 'UI design, Plotly charts, interactive prediction form', pages: ['All Pages'] },
              ].map(member => {
                const colorMap: Record<string, string> = {
                  emerald: 'from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-900/10 border-emerald-200 dark:border-emerald-800/40',
                  amber: 'from-amber-50 to-amber-100 dark:from-amber-900/30 dark:to-amber-900/10 border-amber-200 dark:border-amber-800/40',
                  violet: 'from-violet-50 to-violet-100 dark:from-violet-900/30 dark:to-violet-900/10 border-violet-200 dark:border-violet-800/40',
                  rose: 'from-rose-50 to-rose-100 dark:from-rose-900/30 dark:to-rose-900/10 border-rose-200 dark:border-rose-800/40',
                  cyan: 'from-cyan-50 to-cyan-100 dark:from-cyan-900/30 dark:to-cyan-900/10 border-cyan-200 dark:border-cyan-800/40',
                }
                const textColorMap: Record<string, string> = {
                  emerald: 'text-emerald-600 dark:text-emerald-400',
                  amber: 'text-amber-600 dark:text-amber-400',
                  violet: 'text-violet-600 dark:text-violet-400',
                  rose: 'text-rose-600 dark:text-rose-400',
                  cyan: 'text-cyan-600 dark:text-cyan-400',
                }
                const bgMap: Record<string, string> = {
                  emerald: 'from-emerald-500/20 to-emerald-600/5',
                  amber: 'from-amber-500/20 to-amber-600/5',
                  violet: 'from-violet-500/20 to-violet-600/5',
                  rose: 'from-rose-500/20 to-rose-600/5',
                  cyan: 'from-cyan-500/20 to-cyan-600/5',
                }
                return (
                  <div key={member.role} className={`flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br ${colorMap[member.color]} border`}>
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${bgMap[member.color]} flex items-center justify-center ${textColorMap[member.color]}`}>
                      {member.icon}
                    </div>
                    <span className={`text-xs font-bold ${textColorMap[member.color]}`}>{member.role}</span>
                    <p className="text-[10px] text-muted-foreground leading-tight">{member.desc}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {member.pages.map(page => (
                        <Badge key={page} variant="outline" className="text-[8px] py-0">{page}</Badge>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── RENDER: Supervised Tab ──────────────────────────
  const renderSupervisedTab = () => {
    if (!supervisedData) {
      return (
        <div className="space-y-6">
          <SkeletonChart />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonChart /><SkeletonChart />
          </div>
        </div>
      )
    }
    const { model_comparison, feature_importance, target_dist, confusion_matrix } = supervisedData

    // Build gradient color scale for feature importance
    const top20 = feature_importance.slice(0, 20)
    const maxImp = top20[0]?.importance ?? 0
    const minImp = top20[19]?.importance ?? 0
    const importanceColors = top20.map(f => {
      const ratio = maxImp > minImp ? (f.importance - minImp) / (maxImp - minImp) : 1
      if (ratio > 0.7) return CB_EMERALD
      if (ratio > 0.4) return CB_AMBER
      return CB_SLATE
    })

    // Supervised Learning Indicators
    const supervisedIndicators = [
      { label: 'Accuracy', value: Object.values(model_comparison).find(m => m)?.Accuracy ?? 0, best: 'Random Forest' },
      { label: 'Precision', value: Object.values(model_comparison).find(m => m)?.Precision ?? 0, best: 'Random Forest' },
      { label: 'Recall', value: Object.values(model_comparison).find(m => m)?.Recall ?? 0, best: 'Random Forest' },
      { label: 'F1-Score', value: Object.values(model_comparison).find(m => m)?.F1 ?? 0, best: 'Random Forest' },
      { label: 'AUC-ROC', value: Object.values(model_comparison).find(m => m)?.AUC_ROC ?? 0, best: 'Random Forest' },
    ]

    return (
      <div className="space-y-6">
        {/* Supervised Learning Indicators Header */}
        <div className="bg-gradient-to-r from-violet-50 via-violet-50/50 to-transparent dark:from-violet-900/20 dark:via-violet-900/10 dark:to-transparent border border-violet-200 dark:border-violet-800/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Badge className="bg-violet-500 text-white text-[9px]">SUPERVISED LEARNING</Badge>
            <span className="text-sm font-semibold text-violet-700 dark:text-violet-300">Classification Indicators</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {supervisedIndicators.map(ind => (
              <div key={ind.label} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-violet-100 dark:border-violet-700/40">
                <span className="text-[10px] text-muted-foreground">{ind.label}</span>
                <span className="text-xs font-bold text-violet-600 dark:text-violet-400">{ind.value.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Model comparison table */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Brain className="size-4" /> Model Comparison
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead>Accuracy</TableHead>
                  <TableHead>Precision</TableHead>
                  <TableHead>Recall</TableHead>
                  <TableHead>F1</TableHead>
                  <TableHead>AUC-ROC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(model_comparison).map(([name, metrics]) => (
                  <TableRow key={name}>
                    <TableCell className="font-medium text-sm">{name}</TableCell>
                    <TableCell className="text-sm">{metrics.Accuracy.toFixed(4)}</TableCell>
                    <TableCell className="text-sm">{metrics.Precision.toFixed(4)}</TableCell>
                    <TableCell className="text-sm">{metrics.Recall.toFixed(4)}</TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-2">
                        {metrics.F1.toFixed(4)}
                        {name === 'Random Forest' && <Badge variant="default" className="text-[10px]">Best</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{metrics.AUC_ROC.toFixed(4)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feature Importance - render Plot directly with explicit height */}
          <Card className="relative overflow-hidden group shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
              style={{
                backgroundImage: 'linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            <CardHeader className="pb-2 p-5 relative">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <BarChart3 className="size-4" /> Top 20 Feature Importance
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 p-5 relative">
              <Plot
                data={[{
                  y: top20.map(f => f.feature.replace(/_/g, ' ')),
                  x: top20.map(f => f.importance),
                  type: 'bar',
                  orientation: 'h' as const,
                  text: top20.map(f => f.importance.toFixed(4)),
                  textposition: 'auto' as const,
                  marker: { color: importanceColors },
                }]}
                layout={plotlyLayout({
                  height: 650,
                  margin: { l: 180, r: 20, t: 30, b: 50 },
                  xaxis: { title: 'Importance', gridcolor: '#e2e8f0' },
                  yaxis: { autorange: 'reversed' as const, gridcolor: '#e2e8f0' },
                })}
                config={plotlyConfig}
                style={{ width: '100%', height: '650px' }}
              />
            </CardContent>
          </Card>

          <ChartCard title="Target Distribution" icon={<PieIcon className="size-4" />}>
            <Plot
              data={[{
                labels: [`Influenced (${target_dist.influenced_pct}%)`, `Not Influenced (${target_dist.not_influenced_pct}%)`],
                values: [target_dist.influenced, target_dist.not_influenced],
                type: 'pie',
                marker: { colors: [CB_EMERALD, CB_AMBER] },
                hole: 0.45,
                textinfo: 'label+percent',
                showlegend: true,
              }]}
              layout={plotlyLayout({ showlegend: true, legend: { orientation: 'h', y: -0.1 } })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>
        </div>

        {/* Confusion Matrix */}
        <ChartCard title="Confusion Matrix (Random Forest)" icon={<Target className="size-4" />}>
          <Plot
            data={[{
              z: confusion_matrix.matrix,
              x: confusion_matrix.labels,
              y: confusion_matrix.labels,
              type: 'heatmap',
              colorscale: [['0', '#fef3c7'], ['0.5', CB_AMBER], ['1', '#d97706']],
              showscale: true,
              text: confusion_matrix.matrix.map(row => row.map(v => v.toString())),
              texttemplate: '%{text}',
              textfont: { size: 16 },
            }]}
            layout={plotlyLayout({
              height: 300,
              xaxis: { title: 'Predicted' },
              yaxis: { title: 'Actual' },
            })}
            config={plotlyConfig}
            style={{ width: '100%', height: '300px' }}
          />
        </ChartCard>

        {/* Model Performance Comparison Chart */}
        <ChartCard title="Model Performance Comparison" icon={<Activity className="size-4" />}>
          <Plot
            data={Object.entries(model_comparison).map(([name, metrics], idx) => ({
              x: ['Accuracy', 'Precision', 'Recall', 'F1', 'AUC-ROC'],
              y: [metrics.Accuracy, metrics.Precision, metrics.Recall, metrics.F1, metrics.AUC_ROC],
              type: 'bar',
              name,
              marker: { color: [CB_EMERALD, CB_AMBER, CB_SLATE][idx] },
              text: [metrics.Accuracy, metrics.Precision, metrics.Recall, metrics.F1, metrics.AUC_ROC].map(v => v.toFixed(3)),
              textposition: 'auto' as const,
            }))}
            layout={plotlyLayout({
              barmode: 'group',
              yaxis: { range: [0, 1], title: 'Score', dtick: 0.2 },
              xaxis: { title: 'Metric' },
              showlegend: true,
              legend: { orientation: 'h', y: -0.2 },
            })}
            config={plotlyConfig}
            style={{ width: '100%', height: '340px' }}
          />
        </ChartCard>
      </div>
    )
  }

  // ─── RENDER: Unsupervised Tab ────────────────────────
  const renderUnsupervisedTab = () => {
    if (!unsupervisedData) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonChart /><SkeletonChart />
          </div>
          <SkeletonChart />
        </div>
      )
    }
    const { pca_scatter, cluster_profiles, cluster_distribution, pca_explained_variance, personas, radar } = unsupervisedData

    const c0x = pca_scatter.x.filter((_, i) => pca_scatter.cluster[i] === 0)
    const c0y = pca_scatter.y.filter((_, i) => pca_scatter.cluster[i] === 0)
    const c1x = pca_scatter.x.filter((_, i) => pca_scatter.cluster[i] === 1)
    const c1y = pca_scatter.y.filter((_, i) => pca_scatter.cluster[i] === 1)

    // Unsupervised Learning Indicators
    const unsupervisedIndicators = [
      { label: 'Clusters', value: Object.keys(cluster_distribution).length, unit: 'groups' },
      { label: 'PC1 Variance', value: `${(pca_explained_variance[0] * 100).toFixed(1)}%`, unit: '' },
      { label: 'PC2 Variance', value: `${(pca_explained_variance[1] * 100).toFixed(1)}%`, unit: '' },
      { label: 'Total Variance', value: `${((pca_explained_variance[0] + pca_explained_variance[1]) * 100).toFixed(1)}%`, unit: '' },
      { label: 'Methods', value: 2, unit: '(KMeans, PCA)' },
    ]

    return (
      <div className="space-y-6">
        {/* Unsupervised Learning Indicators Header */}
        <div className="bg-gradient-to-r from-teal-50 via-teal-50/50 to-transparent dark:from-teal-900/20 dark:via-teal-900/10 dark:to-transparent border border-teal-200 dark:border-teal-800/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Badge className="bg-teal-500 text-white text-[9px]">UNSUPERVISED LEARNING</Badge>
            <span className="text-sm font-semibold text-teal-700 dark:text-teal-300">Clustering &amp; Dimensionality Reduction Indicators</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {unsupervisedIndicators.map(ind => (
              <div key={ind.label} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-teal-100 dark:border-teal-700/40">
                <span className="text-[10px] text-muted-foreground">{ind.label}</span>
                <span className="text-xs font-bold text-teal-600 dark:text-teal-400">{ind.value}{ind.unit ? ` ${ind.unit}` : ''}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="PCA Scatter Plot" icon={<ScatterChart className="size-4" />}>
            <Plot
              data={[
                { x: c0x, y: c0y, type: 'scatter', mode: 'markers', name: 'Cluster 0', marker: { color: CB_EMERALD, size: 8, opacity: 0.7 } },
                { x: c1x, y: c1y, type: 'scatter', mode: 'markers', name: 'Cluster 1', marker: { color: CB_AMBER, size: 8, opacity: 0.7 } },
              ]}
              layout={plotlyLayout({
                xaxis: { title: `PC1 (${(pca_explained_variance[0] * 100).toFixed(1)}%)` },
                yaxis: { title: `PC2 (${(pca_explained_variance[1] * 100).toFixed(1)}%)` },
                showlegend: true, legend: { orientation: 'h', y: -0.2 },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>

          <ChartCard title="Cluster Distribution" icon={<Users className="size-4" />}>
            <Plot
              data={[{
                x: Object.keys(cluster_distribution).map(k => `Cluster ${k}`),
                y: Object.values(cluster_distribution),
                type: 'bar',
                text: Object.values(cluster_distribution).map(v => v.toString()),
                textposition: 'auto' as const,
                marker: { color: [CB_EMERALD, CB_AMBER] },
              }]}
              layout={plotlyLayout({
                yaxis: { title: 'Count' },
                xaxis: { title: 'Cluster' },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>
        </div>

        {/* Radar Chart */}
        <ChartCard title="Cluster Profile Radar" icon={<Activity className="size-4" />}>
          <Plot
            data={[
              { type: 'scatterpolar', r: radar.cluster0, theta: radar.labels, fill: 'toself', name: 'Cluster 0 (Premium Seekers)', marker: { color: CB_EMERALD } },
              { type: 'scatterpolar', r: radar.cluster1, theta: radar.labels, fill: 'toself', name: 'Cluster 1 (Value Connoisseurs)', marker: { color: CB_AMBER } },
            ]}
            layout={plotlyLayout({
              height: 400,
              polar: { radialaxis: { visible: true, range: [0, 5] } },
              showlegend: true, legend: { orientation: 'h', y: -0.15 },
            })}
            config={plotlyConfig}
            style={{ width: '100%', height: '400px' }}
          />
        </ChartCard>

        {/* PCA Scree Plot + DBSCAN Visualization */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="PCA Explained Variance (Scree Plot)" icon={<Layers className="size-4" />}>
            <Plot
              data={[{
                x: ['PC1', 'PC2', 'PC3+', 'Cumulative'],
                y: [
                  pca_explained_variance[0] * 100,
                  pca_explained_variance[1] * 100,
                  (1 - pca_explained_variance[0] - pca_explained_variance[1]) * 100,
                  (pca_explained_variance[0] + pca_explained_variance[1]) * 100,
                ],
                type: 'bar',
                marker: {
                  color: [
                    CB_EMERALD,
                    CB_TEAL,
                    CB_SLATE,
                    CB_AMBER,
                  ],
                },
                text: [
                  `${(pca_explained_variance[0] * 100).toFixed(1)}%`,
                  `${(pca_explained_variance[1] * 100).toFixed(1)}%`,
                  `${((1 - pca_explained_variance[0] - pca_explained_variance[1]) * 100).toFixed(1)}%`,
                  `${((pca_explained_variance[0] + pca_explained_variance[1]) * 100).toFixed(1)}%`,
                ],
                textposition: 'auto' as const,
              }]}
              layout={plotlyLayout({
                yaxis: { range: [0, 100], title: 'Variance (%)', dtick: 20 },
                xaxis: { title: 'Principal Component' },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>

          <ChartCard title="DBSCAN Outlier Detection" icon={<Shield className="size-4" />}>
            <Plot
              data={[
                {
                  x: pca_scatter.x.filter((_, i) => pca_scatter.dbscan[i] === 0),
                  y: pca_scatter.y.filter((_, i) => pca_scatter.dbscan[i] === 0),
                  type: 'scatter', mode: 'markers', name: 'Inlier',
                  marker: { color: CB_TEAL, size: 8, opacity: 0.7 },
                },
                {
                  x: pca_scatter.x.filter((_, i) => pca_scatter.dbscan[i] === -1),
                  y: pca_scatter.y.filter((_, i) => pca_scatter.dbscan[i] === -1),
                  type: 'scatter', mode: 'markers', name: 'Outlier',
                  marker: { color: CB_ORANGE, size: 12, opacity: 0.9, symbol: 'x' },
                },
              ]}
              layout={plotlyLayout({
                xaxis: { title: `PC1 (${(pca_explained_variance[0] * 100).toFixed(1)}%)` },
                yaxis: { title: `PC2 (${(pca_explained_variance[1] * 100).toFixed(1)}%)` },
                showlegend: true, legend: { orientation: 'h', y: -0.2 },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>
        </div>

        {/* Descriptive Statistics Summary */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="size-4" /> Descriptive Statistics by Cluster
            </CardTitle>
            <CardDescription>Key feature means and packaging influence rate per segment</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Packaging Influence Rate', c0: cluster_profiles['0']?.packaging_influence_pct, c1: cluster_profiles['1']?.packaging_influence_pct, fmt: '%' },
                { label: 'Premium Packaging Score', c0: cluster_profiles['0']?.pkg_premium, c1: cluster_profiles['1']?.pkg_premium, fmt: '' },
                { label: 'Visual Score', c0: cluster_profiles['0']?.pkg_visual_score, c1: cluster_profiles['1']?.pkg_visual_score, fmt: '' },
                { label: 'Overall Pkg Sensitivity', c0: cluster_profiles['0']?.overall_pkg_sensitivity, c1: cluster_profiles['1']?.overall_pkg_sensitivity, fmt: '' },
                { label: 'Natural Ingredients', c0: cluster_profiles['0']?.factor_natural_ingredients, c1: cluster_profiles['1']?.factor_natural_ingredients, fmt: '' },
                { label: 'Brand Fame', c0: cluster_profiles['0']?.factor_brand_fame, c1: cluster_profiles['1']?.factor_brand_fame, fmt: '' },
                { label: 'Avg Age Group', c0: cluster_profiles['0']?.age, c1: cluster_profiles['1']?.age, fmt: '' },
                { label: 'Top 3 Selection (Opt3)', c0: cluster_profiles['0']?.top3_opt3, c1: cluster_profiles['1']?.top3_opt3, fmt: '' },
              ].map(stat => {
                const v0 = stat.c0 ?? 0
                const v1 = stat.c1 ?? 0
                const diff = v0 - v1
                const isHigher = diff > 0
                return (
                  <div key={stat.label} className="p-3 rounded-lg border bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600">
                    <p className="text-[10px] text-muted-foreground mb-2">{stat.label}</p>
                    <div className="flex items-end justify-between gap-2">
                      <div className="text-center">
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{stat.fmt === '%' ? v0.toFixed(1) : v0.toFixed(2)}</span>
                        <p className="text-[9px] text-muted-foreground">Cluster 0</p>
                      </div>
                      <div className="flex flex-col items-center">
                        {diff !== 0 && (
                          <span className={`text-[9px] font-bold ${isHigher ? 'text-emerald-500' : 'text-amber-500'}`}>
                            {isHigher ? '▲' : '▼'} {Math.abs(diff).toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="text-center">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{stat.fmt === '%' ? v1.toFixed(1) : v1.toFixed(2)}</span>
                        <p className="text-[9px] text-muted-foreground">Cluster 1</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Cluster profiles table + personas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2 p-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <BarChart3 className="size-4" /> Cluster Profile Comparison
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 p-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature</TableHead>
                    <TableHead>Cluster 0</TableHead>
                    <TableHead>Cluster 1</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {['factor_natural_ingredients', 'factor_brand_fame', 'pkg_premium', 'pkg_ingredient_image', 'pkg_visual_score', 'overall_pkg_sensitivity', 'packaging_influence_pct'].map(feat => (
                    <TableRow key={feat}>
                      <TableCell className="text-xs">{feat.replace(/_/g, ' ')}</TableCell>
                      <TableCell className="text-xs">{(cluster_profiles['0']?.[feat] ?? 0).toFixed(2)}</TableCell>
                      <TableCell className="text-xs">{(cluster_profiles['1']?.[feat] ?? 0).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2 p-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Users className="size-4" /> Customer Personas
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 p-5 space-y-4">
              {Object.entries(personas).map(([id, persona]) => (
                <div key={id} className="p-4 rounded-lg border hover:shadow-md transition-shadow bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={id === '0' ? 'default' : 'secondary'}>
                      Cluster {id}
                    </Badge>
                    <span className="font-semibold text-sm">{persona.name}</span>
                    <span className="text-xs text-muted-foreground">({persona.thai_name})</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{persona.summary}</p>
                  <p className="text-xs"><Lightbulb className="inline size-3 mr-1 text-amber-500" />{persona.marketing}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // ─── RENDER: Business Tab ────────────────────────────
  const renderBusinessTab = () => {
    if (!businessData) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonChart /><SkeletonChart />
          </div>
        </div>
      )
    }
    const { option_rankings, top3_counts, variants, recommendations, playbook } = businessData

    const topOption = option_rankings.reduce((a, b) => a.score > b.score ? a : b, option_rankings[0])
    const top3Option = Object.entries(top3_counts).reduce((a, b) => b[1] > a[1] ? b : a, Object.entries(top3_counts)[0])
    const totalVariants = Object.keys(variants).length

    return (
      <div className="space-y-6">
        {/* Business Insight Indicators Header */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-50/50 to-transparent dark:from-amber-900/20 dark:via-amber-900/10 dark:to-transparent border border-amber-200 dark:border-amber-800/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Badge className="bg-amber-500 text-white text-[9px]">BUSINESS INSIGHT</Badge>
            <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">Strategic Marketing Recommendations &amp; Segmentation Insights</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-amber-100 dark:border-amber-700/40">
              <span className="text-[10px] text-muted-foreground">Top Option</span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{topOption.option}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-amber-100 dark:border-amber-700/40">
              <span className="text-[10px] text-muted-foreground">Variants</span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{totalVariants}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-amber-100 dark:border-amber-700/40">
              <span className="text-[10px] text-muted-foreground">Recommendations</span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{recommendations.length}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-amber-100 dark:border-amber-700/40">
              <span className="text-[10px] text-muted-foreground">Phases</span>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{Object.keys(playbook).length}</span>
            </div>
          </div>
        </div>

        {/* Business summary stats row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <MetricCard label="Top Ranked Option" value={topOption.option} icon={<Star className="size-5" />} gradientFrom="from-emerald-500/20 to-emerald-600/5" accentColor="border-l-emerald-500" trend="up" />
          <MetricCard label="Most Selected Top 3" value={`${top3Option[0]}`} icon={<TrendingUp className="size-5" />} gradientFrom="from-amber-500/20 to-amber-600/5" accentColor="border-l-amber-500" trend="neutral" />
          <MetricCard label="Product Variants" value={totalVariants.toString()} icon={<Package className="size-5" />} gradientFrom="from-cyan-500/20 to-cyan-600/5" accentColor="border-l-cyan-500" trend="neutral" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Option Rankings" icon={<BarChart3 className="size-4" />}>
            <Plot
              data={[{
                x: option_rankings.map(o => o.option),
                y: option_rankings.map(o => o.score),
                type: 'bar',
                text: option_rankings.map(o => o.score.toFixed(2)),
                textposition: 'auto' as const,
                marker: { color: option_rankings.map(o => o.score > 3.5 ? CB_EMERALD : o.score > 3 ? CB_AMBER : CB_SLATE) },
              }]}
              layout={plotlyLayout({
                yaxis: { range: [0, 5], title: 'Average Score' },
                xaxis: { title: 'Package Option' },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>

          <ChartCard title="Top 3 Selection Counts" icon={<TrendingUp className="size-4" />}>
            <Plot
              data={[{
                x: Object.keys(top3_counts),
                y: Object.values(top3_counts),
                type: 'bar',
                text: Object.values(top3_counts).map((v: number) => v.toString()),
                textposition: 'auto' as const,
                marker: { color: Object.values(top3_counts).map((v: number) => v > 80 ? CB_EMERALD : v > 40 ? CB_AMBER : CB_SLATE) },
              }]}
              layout={plotlyLayout({
                yaxis: { title: 'Times Selected' },
                xaxis: { title: 'Package Option' },
              })}
              config={plotlyConfig}
              style={{ width: '100%', height: '320px' }}
            />
          </ChartCard>
        </div>

        {/* Variant Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(variants).map(([name, variant]) => (
            <Card key={name} className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2 p-5">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Package className="size-4" />
                  {name}
                </CardTitle>
                <CardDescription>{variant.style}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 p-5 space-y-4">
                <div>
                  <p className="text-sm font-medium mb-1">Target: {variant.target}</p>
                  <p className="text-sm font-medium mb-1">Options: {variant.options.join(', ')}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Key Features:</p>
                  {variant.key_features.map((f, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CheckCircle2 className="size-3 text-emerald-500" /> {f}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recommendations */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="size-4" /> Strategic Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 p-5 space-y-4">
            {recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-3 p-4 rounded-lg border hover:shadow-md transition-shadow bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                <Badge variant={rec.priority === 'High' ? 'default' : 'secondary'} className="mt-0.5 shrink-0">
                  {rec.priority}
                </Badge>
                <div>
                  <p className="font-medium text-sm">{rec.title}</p>
                  <p className="text-xs text-muted-foreground">{rec.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Playbook Timeline */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Clock className="size-4" /> Phase Playbook
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.entries(playbook).map(([key, phase]) => (
                <div key={key} className="p-4 rounded-lg border hover:shadow-md transition-shadow bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500/20 to-emerald-600/5 text-emerald-500 flex items-center justify-center text-xs font-bold">
                      {key.replace('phase', '')}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{phase.name}</p>
                      <p className="text-xs text-muted-foreground">{phase.timeline}</p>
                    </div>
                  </div>
                  <ul className="space-y-1">
                    {phase.actions.map((action, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                        <ArrowRight className="size-3 mt-0.5 shrink-0 text-emerald-500" />
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── RENDER: Feature Contributions (SHAP-like) ────────
  const renderFeatureContributions = () => {
    if (featureContributions.length === 0) return null
    return (
      <Card className="shadow-md hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <CardHeader className="pb-2 p-5">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="size-4 text-emerald-500" /> Feature Contributions (SHAP-like)
          </CardTitle>
          <CardDescription>How each top feature pushes the prediction toward Influenced or Not Influenced</CardDescription>
        </CardHeader>
        <CardContent className="pt-0 p-5">
          <div className="space-y-3">
            {featureContributions.map(fc => {
              const barWidth = Math.abs(fc.contribution) / maxAbsContribution * 100
              return (
                <div key={fc.rawFeature} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium truncate max-w-[240px]">{fc.feature}</span>
                    <span className="text-muted-foreground">
                      Your: {fc.userValue.toFixed(2)} | Mean: {fc.meanValue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-amber-600 w-16 text-right shrink-0">Not Influenced</span>
                    <div className="flex-1 h-4 bg-muted/30 rounded-full overflow-hidden relative">
                      {/* Center line */}
                      <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
                      {fc.direction === 'influenced' ? (
                        <div
                          className="absolute top-0 h-full bg-emerald-500 rounded-r-full transition-all duration-500"
                          style={{ left: '50%', width: `${barWidth / 2}%` }}
                        />
                      ) : (
                        <div
                          className="absolute top-0 h-full bg-amber-500 rounded-l-full transition-all duration-500"
                          style={{ right: '50%', width: `${barWidth / 2}%` }}
                        />
                      )}
                    </div>
                    <span className="text-[10px] text-emerald-600 w-12 shrink-0">Influenced</span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    )
  }

  // ─── RENDER: Comparison View ──────────────────────────
  const renderComparisonView = () => {
    if (!savedResult || !predictionResult || predictionResult.error) return null

    const currentVec = buildFeatureVector()
    const diffFeatures = featureImportance
      ? featureImportance.feature_importance.slice(0, 10).map(f => {
          const savedVal = savedFeatureVector?.[f.feature] ?? 0
          const currentVal = currentVec[f.feature] ?? 0
          return {
            feature: f.feature.replace(/_/g, ' '),
            savedVal,
            currentVal,
            diff: currentVal - savedVal,
            importance: f.importance,
          }
        })
      : []

    return (
      <div className="space-y-6">
        <Card className="shadow-md border-2 border-emerald-500/30 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <GitCompare className="size-4 text-emerald-500" /> Side-by-Side Comparison
              </CardTitle>
              <Button variant="outline" size="sm" onClick={clearComparison} className="gap-1.5 text-xs">
                <X className="size-3.5" /> Clear Comparison
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Saved prediction */}
              <div className="space-y-4 p-4 rounded-lg border bg-amber-50/50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/40">
                <div className="text-center">
                  <Badge variant="secondary" className="mb-2">Saved Prediction</Badge>
                  <MiniPredictionGauge probability={savedResult.probability_yes ?? 0} label="Saved" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Model Probabilities:</p>
                  {[
                    { name: 'RF', prob: savedResult.probability_yes },
                    { name: 'XGB', prob: savedResult.xgboost_probability_yes },
                    { name: 'LR', prob: savedResult.lr_probability_yes },
                  ].map(m => (
                    <div key={m.name} className="flex items-center justify-between text-xs">
                      <span>{m.name}</span>
                      <span className="font-bold">{((m.prob ?? 0) * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  <Package className="inline size-3 mr-1" />
                  {savedResult.variant_recommendation}
                </p>
              </div>

              {/* Current prediction */}
              <div className="space-y-4 p-4 rounded-lg border bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/40">
                <div className="text-center">
                  <Badge variant="default" className="mb-2">Current Prediction</Badge>
                  <MiniPredictionGauge probability={predictionResult.probability_yes ?? 0} label="Current" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Model Probabilities:</p>
                  {[
                    { name: 'RF', prob: predictionResult.probability_yes },
                    { name: 'XGB', prob: predictionResult.xgboost_probability_yes },
                    { name: 'LR', prob: predictionResult.lr_probability_yes },
                  ].map(m => (
                    <div key={m.name} className="flex items-center justify-between text-xs">
                      <span>{m.name}</span>
                      <span className="font-bold">{((m.prob ?? 0) * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  <Package className="inline size-3 mr-1" />
                  {predictionResult.variant_recommendation}
                </p>
              </div>
            </div>

            {/* Feature differences */}
            {diffFeatures.length > 0 && (
              <div className="mt-6 space-y-3">
                <h4 className="text-sm font-semibold">Key Feature Differences</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {diffFeatures.filter(d => d.diff !== 0).map(df => (
                    <div key={df.feature} className="flex items-center justify-between p-2 rounded border text-xs bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                      <span className="truncate max-w-[180px] font-medium">{df.feature}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{df.savedVal.toFixed(1)}</span>
                        <span className="text-muted-foreground">→</span>
                        <span className={df.diff > 0 ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                          {df.currentVal.toFixed(1)}
                        </span>
                        {df.diff > 0 ? (
                          <ArrowUpRight className="size-3 text-emerald-500" />
                        ) : (
                          <ArrowDownRight className="size-3 text-amber-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── RENDER: Prediction Tab ──────────────────────────
  const renderPredictionTab = () => {
    const topOptAvgs = Object.entries(engineeredFeatures.optAvgs)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)

    return (
      <div className="space-y-6">
        {/* Preset & Reset buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={applyMaxPreset} className="gap-2 bg-emerald-600 hover:bg-emerald-700 hover:brightness-110 transition-all">
                    <Star className="size-4" /> Max Influence
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Loads the profile of the top-influenced customer (RF P(yes)=96%)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={applyMinPreset} variant="outline" className="gap-2 border-amber-500/50 text-amber-600 hover:bg-amber-500/10 hover:brightness-110 transition-all">
                    <TrendingDown className="size-4" /> Min Influence
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>Loads a minimal-influence profile with lowest scores (for comparison)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={() => setShowSaveDialog(!showSaveDialog)} variant="outline" className="gap-2 border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10 transition-all">
                    <Bookmark className="size-4" /> Save Preset
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Save current inputs as a named preset</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={() => setShowPresets(!showPresets)} variant="outline" className="gap-2 hover:brightness-110 transition-all">
                    <FolderOpen className="size-4" /> Load Preset
                    {presets.length > 0 && <Badge variant="secondary" className="text-[9px] ml-1">{presets.length}</Badge>}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Load a saved preset configuration</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Button variant="outline" onClick={resetInputs} className="gap-2 hover:brightness-110 transition-all">
            <RotateCcw className="size-4" /> Reset All
          </Button>
          <div className="ml-auto text-xs text-muted-foreground">
            Top 3 selected: {top3Selected.length}/3
            {top3Selected.length !== 3 && <span className="text-amber-500 ml-1">(select exactly 3)</span>}
          </div>
        </div>

        {/* Save Preset Dialog */}
        <AnimatePresence>
          {showSaveDialog && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.03] to-transparent shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Save className="size-4 text-emerald-500 shrink-0" />
                    <input
                      type="text"
                      value={presetName}
                      onChange={e => setPresetName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && saveAsPreset()}
                      placeholder="Preset name (e.g. 'Premium Cat Lover')"
                      className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      autoFocus
                    />
                    <Button onClick={saveAsPreset} disabled={!presetName.trim()} className="gap-1.5 bg-emerald-600 hover:bg-emerald-700">
                      <Save className="size-3.5" /> Save
                    </Button>
                    <Button onClick={() => { setShowSaveDialog(false); setPresetName('') }} variant="ghost" size="icon" className="shrink-0">
                      <X className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Load Preset Panel */}
        <AnimatePresence>
          {showPresets && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.03] to-transparent shadow-sm">
                <CardHeader className="pb-2 p-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <FolderOpen className="size-4 text-emerald-500" /> Saved Presets
                      <Badge variant="outline" className="text-[10px]">{presets.length}</Badge>
                    </CardTitle>
                    <Button onClick={() => setShowPresets(false)} variant="ghost" size="icon" className="size-7">
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 p-4">
                  {presets.length === 0 ? (
                    <div className="text-center py-6 text-sm text-muted-foreground">
                      <Bookmark className="size-8 mx-auto mb-2 opacity-30" />
                      <p>No saved presets yet.</p>
                      <p className="text-xs mt-1">Click "Save Preset" to save your current input configuration.</p>
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2 custom-scrollbar">
                      {presets.map(preset => (
                        <div key={preset.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                          <button
                            onClick={() => loadPreset(preset)}
                            className="flex-1 flex items-center gap-3 text-left min-w-0"
                          >
                            <Bookmark className={`size-4 shrink-0 ${preset.isBuiltin ? 'text-emerald-500' : 'text-amber-500'}`} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{preset.name}</p>
                              {preset.description && <p className="text-[10px] text-muted-foreground truncate">{preset.description}</p>}
                              <p className="text-[9px] text-muted-foreground">{new Date(preset.createdAt).toLocaleDateString()}</p>
                            </div>
                          </button>
                          {!preset.isBuiltin && (
                            <Button variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground hover:text-destructive" onClick={(e) => { e.stopPropagation(); deletePreset(preset.id) }}>
                              <Trash2 className="size-3" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Engineered Features Preview */}
        <Card className="border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.02] to-transparent shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="size-4 text-emerald-500" />
              Live Engineered Features Preview
              <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30">Real-time</Badge>
            </CardTitle>
            <CardDescription>Auto-computed values update as you adjust inputs</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: 'pkg_visual_score', value: engineeredFeatures.pkgVisual, desc: 'Avg of premium, cat_img, food_img, ingredient_img' },
                { label: 'pkg_trust_score', value: engineeredFeatures.pkgTrust, desc: 'Avg of eco, origin, benefit, guarantee' },
                { label: 'factor_health_score', value: engineeredFeatures.factorHealth, desc: 'Avg of natural, imported ingredients' },
                { label: 'factor_quality_score', value: engineeredFeatures.factorQuality, desc: 'Avg of tasty, brand_fame' },
                { label: 'overall_pkg_sensitivity', value: engineeredFeatures.overallPkg, desc: 'Avg of all 8 pkg features' },
              ].map(feat => (
                <div key={feat.label} className="p-3 rounded-lg border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium font-mono">{feat.label}</span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{feat.value.toFixed(2)}</span>
                  </div>
                  <Progress value={(feat.value / 5) * 100} max={100} className="h-1.5 mb-1" />
                  <p className="text-[10px] text-muted-foreground">{feat.desc}</p>
                </div>
              ))}
              {topOptAvgs.map(([key, val]) => (
                <div key={key} className="p-3 rounded-lg border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium font-mono">{key}_avg</span>
                    <span className="text-sm font-bold text-amber-600 dark:text-amber-400">{val.toFixed(2)}</span>
                  </div>
                  <Progress value={(val / 5) * 100} max={100} className="h-1.5 mb-1" />
                  <p className="text-[10px] text-muted-foreground">Top rated option avg</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Factor Inputs */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Shield className="size-4" /> Factor Importance Ratings
            </CardTitle>
            <CardDescription>Rate how important each factor is to you (1=Not important, 5=Very important)</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FACTOR_FEATURES.map(f => (
                <div key={f.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm flex items-center gap-1.5">
                      {f.label}
                      {f.top10 && <Badge variant="default" className="text-[9px] px-1 py-0">Top 10</Badge>}
                    </Label>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{factorValues[f.key]}</span>
                  </div>
                  <EnhancedSlider
                    value={factorValues[f.key]}
                    onValueChange={v => setFactorValues(prev => ({ ...prev, [f.key]: v }))}
                    top10={f.top10}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Package Inputs */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Package className="size-4" /> Package Feature Importance
            </CardTitle>
            <CardDescription>Rate how important each packaging feature is (1-5)</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PKG_FEATURES.map(f => (
                <div key={f.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm flex items-center gap-1.5">
                      {f.label}
                      {f.top10 && <Badge variant="default" className="text-[9px] px-1 py-0">Top 10</Badge>}
                    </Label>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{pkgValues[f.key]}</span>
                  </div>
                  <EnhancedSlider
                    value={pkgValues[f.key]}
                    onValueChange={v => setPkgValues(prev => ({ ...prev, [f.key]: v }))}
                    top10={f.top10}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Option Ratings (Accordion) */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Eye className="size-4" /> Package Option Ratings
            </CardTitle>
            <CardDescription>Rate each package option on 5 dimensions</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 p-5">
            <Accordion type="multiple" defaultValue={['opt3', 'opt8']}>
              {OPTIONS_ORDER.map(optNum => {
                const optKey = `opt${optNum}`
                return (
                  <AccordionItem key={optKey} value={optKey}>
                    <AccordionTrigger className="text-sm hover:no-underline">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Option {optNum}</span>
                        <Badge variant="outline" className="text-[9px]">
                          avg: {engineeredFeatures.optAvgs[optKey]?.toFixed(1) ?? '3.0'}
                        </Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {OPT_RATINGS.map(r => {
                          const key = `${optKey}_${r}`
                          return (
                            <div key={key} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <Label className="text-sm">{OPT_RATING_LABELS[r]}</Label>
                                <span className="text-xs font-bold">{optValues[key]}</span>
                              </div>
                              <EnhancedSlider
                                value={optValues[key]}
                                onValueChange={v => setOptValues(prev => ({ ...prev, [key]: v }))}
                              />
                            </div>
                          )
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          </CardContent>
        </Card>

        {/* Top 3 Selection + Demographics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top 3 */}
          <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2 p-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Star className="size-4" /> Top 3 Package Choices
              </CardTitle>
              <CardDescription>Select exactly 3 options you prefer most</CardDescription>
            </CardHeader>
            <CardContent className="pt-0 p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {OPTIONS_ORDER.map(optNum => {
                  const optKey = `opt${optNum}`
                  const isSelected = top3Selected.includes(optKey)
                  const isDisabled = !isSelected && top3Selected.length >= 3
                  return (
                    <label key={optKey} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all ${isSelected ? 'border-emerald-500 bg-emerald-500/10' : isDisabled ? 'opacity-40 cursor-not-allowed' : 'hover:border-emerald-500/50'}`}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleTop3(optKey)}
                        disabled={isDisabled}
                      />
                      <span className="text-sm font-medium">Option {optNum}</span>
                    </label>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Demographics */}
          <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2 p-5">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Users className="size-4" /> Demographics
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 p-5 space-y-4">
              {/* Age */}
              <div className="space-y-1.5">
                <Label className="text-sm">Age Group</Label>
                <RadioGroup value={age} onValueChange={setAge} className="flex flex-wrap gap-2">
                  {Object.entries(AGE_OPTIONS).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={k} id={`age-${k}`} />
                      <Label htmlFor={`age-${k}`} className="text-sm cursor-pointer">{v}</Label>
                    </label>
                  ))}
                </RadioGroup>
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <Label className="text-sm">Gender</Label>
                <RadioGroup value={gender} onValueChange={setGender} className="flex flex-wrap gap-2">
                  {Object.entries(GENDER_OPTIONS).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={k} id={`gender-${k}`} />
                      <Label htmlFor={`gender-${k}`} className="text-sm cursor-pointer">{v}</Label>
                    </label>
                  ))}
                </RadioGroup>
              </div>

              {/* Marital */}
              <div className="space-y-1.5">
                <Label className="text-sm">Marital Status</Label>
                <RadioGroup value={marital} onValueChange={setMarital} className="flex flex-wrap gap-2">
                  {Object.entries(MARITAL_OPTIONS).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={k} id={`marital-${k}`} />
                      <Label htmlFor={`marital-${k}`} className="text-sm cursor-pointer">{v}</Label>
                    </label>
                  ))}
                </RadioGroup>
              </div>

              {/* Meaning */}
              <div className="space-y-1.5">
                <Label className="text-sm">What does your cat mean to you?</Label>
                <RadioGroup value={meaning} onValueChange={setMeaning} className="flex flex-wrap gap-2">
                  {Object.entries(MEANING_OPTIONS).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={k} id={`meaning-${k}`} />
                      <Label htmlFor={`meaning-${k}`} className="text-sm cursor-pointer">{v}</Label>
                    </label>
                  ))}
                </RadioGroup>
              </div>

              {/* Image Preference */}
              <div className="space-y-1.5">
                <Label className="text-sm">Image Style Preference</Label>
                <RadioGroup value={imgPref} onValueChange={setImgPref} className="flex flex-wrap gap-2">
                  {Object.entries(IMG_PREF_OPTIONS).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={k} id={`imgpref-${k}`} />
                      <Label htmlFor={`imgpref-${k}`} className="text-sm cursor-pointer">{v}</Label>
                    </label>
                  ))}
                </RadioGroup>
              </div>

              {/* Breed */}
              <div className="space-y-1.5">
                <Label className="text-sm">Cat Breed</Label>
                <Select value={breed} onValueChange={setBreed}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(BREED_OPTIONS).map(([k, v]) => (
                      <SelectItem key={k} value={k} className="text-sm">{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Brand */}
              <div className="space-y-1.5">
                <Label className="text-sm">Current Cat Food Brand</Label>
                <Select value={brand} onValueChange={setBrand}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(BRAND_OPTIONS).map(([k, v]) => (
                      <SelectItem key={k} value={k} className="text-sm">{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Predict + Compare Buttons */}
        <div className="flex justify-center gap-3">
          <Button
            onClick={handlePredict}
            disabled={predicting || top3Selected.length !== 3}
            size="lg"
            className="gap-2 px-12 bg-emerald-600 hover:bg-emerald-700 hover:brightness-110 text-white shadow-lg shadow-emerald-500/20 transition-all"
          >
            {predicting ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            {predicting ? 'Analyzing...' : 'Run Prediction'}
          </Button>
          {predictionResult && !predictionResult.error && (
            <Button
              onClick={handleCompare}
              variant="outline"
              size="lg"
              className="gap-2 border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10 transition-all"
            >
              <GitCompare className="size-5" /> Compare
            </Button>
          )}
        </div>

        {/* Comparison View or Single Result */}
        {comparisonMode && savedResult && predictionResult && !predictionResult.error ? (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              {renderComparisonView()}
            </motion.div>
          </AnimatePresence>
        ) : (
          <AnimatePresence>
            {predictionResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                {predictionResult.error ? (
                  <Card className="border-red-500/50 bg-red-500/5 shadow-sm">
                    <CardContent className="p-5 flex items-center gap-3">
                      <AlertCircle className="size-5 text-red-500" />
                      <p className="text-sm text-red-600">{predictionResult.error}</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-6">
                    {/* Main result card with improved gauge */}
                    <Card className={`border-2 shadow-md ${predictionResult.prediction === 1 ? 'border-emerald-500/50 bg-gradient-to-br from-emerald-500/[0.03] to-transparent' : 'border-amber-500/50 bg-gradient-to-br from-amber-500/[0.03] to-transparent'} bg-white dark:bg-slate-800 backdrop-blur-sm`}>
                      <CardHeader className="pb-2 p-5">
                        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                          <Gauge className="size-4" /> Prediction Result
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0 p-5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {/* Improved gauge visualization */}
                          <div className="flex flex-col items-center justify-center">
                            <PredictionGauge
                              probability={predictionResult.probability_yes ?? 0}
                              animated={animatedProb}
                            />
                            <Badge variant={predictionResult.prediction === 1 ? 'default' : 'secondary'} className="mt-2">
                              {predictionResult.prediction_label}
                            </Badge>
                          </div>

                          {/* Multi-model probabilities */}
                          <div className="space-y-4">
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Model Probabilities</h4>
                            {[
                              { name: 'Random Forest', prob: predictionResult.probability_yes },
                              { name: 'XGBoost', prob: predictionResult.xgboost_probability_yes },
                              { name: 'Logistic Regression', prob: predictionResult.lr_probability_yes },
                            ].map(m => (
                              <div key={m.name} className="space-y-1">
                                <div className="flex justify-between text-sm">
                                  <span>{m.name}</span>
                                  <span className="font-bold">{(m.prob ? m.prob * 100 : 0).toFixed(1)}%</span>
                                </div>
                                <Progress value={(m.prob ?? 0) * 100} max={100} className="h-2" />
                              </div>
                            ))}
                          </div>

                          {/* Business insight */}
                          <div className="space-y-4">
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Business Insight</h4>
                            <div className="p-4 rounded-lg border bg-white/50 dark:bg-slate-700/50 backdrop-blur-sm border-slate-200 dark:border-slate-700">
                              <p className="text-sm text-muted-foreground mb-2">{predictionResult.business_insight}</p>
                              <Separator className="my-2" />
                              <div className="flex items-center gap-2">
                                <Package className="size-3 text-emerald-500" />
                                <span className="text-sm font-medium">Recommended: {predictionResult.variant_recommendation}</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={downloadReport} className="gap-1.5 text-xs hover:brightness-110 transition-all">
                                      <Download className="size-3" /> JSON
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Download as JSON</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5 text-xs hover:brightness-110 transition-all">
                                      <FileSpreadsheet className="size-3" /> CSV
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Export as CSV</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={downloadTextReport} className="gap-1.5 text-xs hover:brightness-110 transition-all">
                                      <FileText className="size-3" /> PDF
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Download as text report</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Unsupervised result */}
                    {unsupervisedResult && !unsupervisedResult.error && (
                      <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                        <CardHeader className="pb-2 p-5">
                          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                            <Layers className="size-4" /> Cluster Assignment
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0 p-5">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="p-4 rounded-lg border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                              <p className="text-xs text-muted-foreground">Cluster</p>
                              <p className="text-lg font-bold">{unsupervisedResult.cluster}</p>
                            </div>
                            <div className="p-4 rounded-lg border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                              <p className="text-xs text-muted-foreground">Persona</p>
                              <p className="text-sm font-bold">{unsupervisedResult.persona}</p>
                              <p className="text-xs text-muted-foreground">{unsupervisedResult.persona_thai}</p>
                            </div>
                            <div className="p-4 rounded-lg border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                              <p className="text-xs text-muted-foreground">Marketing Insight</p>
                              <p className="text-xs">{unsupervisedResult.marketing}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Sensitivity Analysis */}
                    {sensitivityAnalysis.length > 0 && (
                      <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                        <CardHeader className="pb-2 p-5">
                          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                            <Activity className="size-4" /> Sensitivity Analysis (Top 5 Features)
                          </CardTitle>
                          <CardDescription>Comparing your values vs. dataset mean</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0 p-5">
                          <div className="space-y-4">
                            {sensitivityAnalysis.map(f => (
                              <div key={f.feature} className="space-y-1">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="font-medium truncate max-w-[240px]">{f.feature}</span>
                                  <div className="flex items-center gap-3">
                                    <span className="text-emerald-600 dark:text-emerald-400">You: {f.userValue.toFixed(2)}</span>
                                    <span className="text-muted-foreground">Mean: {f.meanValue.toFixed(2)}</span>
                                    {f.userValue > f.meanValue ? (
                                      <ArrowUpRight className="size-3 text-emerald-500" />
                                    ) : f.userValue < f.meanValue ? (
                                      <ArrowDownRight className="size-3 text-amber-500" />
                                    ) : (
                                      <CircleDot className="size-3 text-muted-foreground" />
                                    )}
                                  </div>
                                </div>
                                <div className="flex gap-1 items-center">
                                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(f.userValue / 5) * 100}%` }} />
                                  </div>
                                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                    <div className="h-full bg-amber-500/60 rounded-full" style={{ width: `${(f.meanValue / 5) * 100}%` }} />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Feature Contributions (SHAP-like) */}
                    {renderFeatureContributions()}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* Prediction History - DB Backed */}
        {predictionHistory.length > 0 && (
          <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2 p-5">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <History className="size-4" /> Prediction History
                  <Badge variant="outline" className="text-[10px]">{predictionHistory.length} records</Badge>
                  <Badge variant="secondary" className="text-[9px] gap-1"><Database className="size-2.5" /> SQLite</Badge>
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={clearAllHistory} className="text-xs text-muted-foreground hover:text-destructive h-7 gap-1">
                  <Trash2 className="size-3" /> Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 p-5">
              <div className="max-h-72 overflow-y-auto space-y-2 custom-scrollbar">
                {predictionHistory.map(entry => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 group"
                  >
                    <button
                      onClick={() => restoreFromHistory(entry)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <Badge variant={entry.prediction === 1 ? 'default' : 'secondary'} className="shrink-0">
                        {entry.prediction === 1 ? 'YES' : 'NO'}
                      </Badge>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{(entry.probabilityYes * 100).toFixed(1)}%</span>
                        {entry.xgboostProbabilityYes > 0 && (
                          <span className="text-[10px] text-muted-foreground">XGB: {(entry.xgboostProbabilityYes * 100).toFixed(0)}%</span>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground truncate max-w-[200px]">{entry.variantRecommendation}</span>
                      {entry.persona && (
                        <Badge variant="outline" className="text-[8px] shrink-0">{entry.persona}</Badge>
                      )}
                      <span className="text-[10px] text-muted-foreground ml-auto shrink-0">
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                      onClick={(e) => { e.stopPropagation(); deleteHistoryEntry(entry.id) }}
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Feature Mapping Explainer */}
        <Card className="shadow-sm hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <CardHeader className="pb-2 p-5">
            <button
              onClick={() => setShowMapping(!showMapping)}
              className="flex items-center gap-2 text-sm font-semibold w-full text-left"
            >
              <Info className="size-4" /> Feature Mapping Explainer
              <ChevronUp className={`size-4 ml-auto transition-transform ${showMapping ? '' : 'rotate-180'}`} />
            </button>
          </CardHeader>
          {showMapping && (
            <CardContent className="pt-0 p-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Importance</TableHead>
                    <TableHead>Survey Question</TableHead>
                    <TableHead>UI Component</TableHead>
                    <TableHead>Model Features</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {FEATURE_MAPPING.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Badge variant={row.importance === 'HIGH' ? 'default' : row.importance === 'MEDIUM' ? 'secondary' : 'outline'} className="text-[9px]">
                          {row.importance}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{row.question}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{row.uiType}</TableCell>
                      <TableCell className="text-sm font-mono text-muted-foreground">{row.features}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      </div>
    )
  }

  // ─── MAIN RENDER ─────────────────────────────────────
  const tabItems = [
    { value: 'home', label: 'Home', icon: <Home className="size-4" /> },
    { value: 'supervised', label: 'Supervised Learning', icon: <Brain className="size-4" /> },
    { value: 'unsupervised', label: 'Unsupervised Learning', icon: <ScatterChart className="size-4" /> },
    { value: 'business', label: 'Business Insight', icon: <Briefcase className="size-4" /> },
    { value: 'prediction', label: 'Prediction', icon: <Sparkles className="size-4" /> },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
      {/* Header with gradient */}
      <header className="sticky top-0 z-50 border-b backdrop-blur-sm bg-background/80 shadow-sm border-slate-200 dark:border-slate-700">
        <div className="bg-gradient-to-r from-emerald-500/10 via-transparent to-amber-500/5 absolute inset-0 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-gradient-to-br from-emerald-500/20 to-emerald-600/5 rounded-lg p-1.5">
              <Zap className="size-5 text-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold">Cat Food Packaging AI</h1>
                <Badge variant="outline" className="text-[9px] border-emerald-500/30 text-emerald-600">
                  ML Dashboard
                </Badge>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              </div>
              <p className="text-sm text-muted-foreground hidden sm:block">Predictive analytics for cat food packaging influence</p>
            </div>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={fetchData} className="size-8" aria-label="Refresh data">
                  <RotateCcw className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh dashboard data</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={toggleDarkMode} className="size-8" aria-label="Toggle dark mode">
                  {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{darkMode ? 'Switch to light mode' : 'Switch to dark mode'}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div className="h-0.5 bg-gradient-to-r from-emerald-500 via-emerald-500/50 to-transparent" />
      </header>

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full flex h-auto p-1 bg-muted/50 rounded-lg">
            {tabItems.map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex-1 gap-1.5 text-xs data-[state=active]:shadow-sm data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-600 transition-all duration-300 py-2"
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="mt-6">
            <TabsContent value="home">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                {renderHomeTab()}
              </motion.div>
            </TabsContent>
            <TabsContent value="supervised">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                {renderSupervisedTab()}
              </motion.div>
            </TabsContent>
            <TabsContent value="unsupervised">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                {renderUnsupervisedTab()}
              </motion.div>
            </TabsContent>
            <TabsContent value="business">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                {renderBusinessTab()}
              </motion.div>
            </TabsContent>
            <TabsContent value="prediction">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                {renderPredictionTab()}
              </motion.div>
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Footer */}
      <footer className="mt-auto">
        <Separator className="bg-slate-200 dark:bg-slate-700" />
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Zap className="size-3 text-emerald-500" />
                <span>Cat Food Packaging AI Dashboard</span>
                <Badge variant="outline" className="text-[9px]">v5.0</Badge>
                <Badge variant="outline" className="text-[9px]">Next.js 16</Badge>
              </div>
              <div className="flex items-center gap-3">
                <span>Best Model: Random Forest (F1: 0.7907, Acc: 81.4%)</span>
                <span className="text-border">|</span>
                <span>148 Thai Cat Owners</span>
                <span className="text-border">|</span>
                <span>141 Features</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

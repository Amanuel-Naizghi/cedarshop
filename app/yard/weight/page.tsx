"use client";

import { useState, type FormEvent } from "react";

import { YardHeading } from "@/components/yard/YardUI";
import useFirestoreCollection from "@/hooks/useFirestoreCollection";
import type { ProductRecord } from "@/types/business";
import type { WeightCalculationResult } from "@/types/weight";
import { calculateWeight } from "@/utils/weightCalculation";

export default function WeightPage() {
  const { items: products, loading, error: productsError } =
    useFirestoreCollection<ProductRecord>("products");
  const [productId, setProductId] = useState("");
  const [measuredWeight, setMeasuredWeight] = useState("");
  const [moistureContent, setMoistureContent] = useState("");
  const [unit, setUnit] = useState("kg");
  const [error, setError] = useState("");
  const [calculation, setCalculation] = useState<{ target: number; result: WeightCalculationResult } | null>(null);
  const setResult = (result: WeightCalculationResult | null) =>
    setCalculation(result && typeof target === "number" ? { target, result } : null);

  const product = products.find((item) => item.id === productId);
  const target = product?.targetMoistureContent;
  const hasTarget = typeof target === "number" && Number.isFinite(target) && target >= 0;
  const result = hasTarget && calculation?.target === target ? calculation.result : null;

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    if (!product || !hasTarget) {
      setError("Select a product with a configured target moisture percentage.");
      return;
    }
    if (!measuredWeight.trim() || !moistureContent.trim()) {
      setError("Enter both measured weight and current moisture content.");
      return;
    }
    try {
      setResult(calculateWeight({
        measuredWeight: Number(measuredWeight),
        moistureContent: Number(moistureContent),
        targetMoistureContent: target,
      }));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not calculate weight.");
    }
  }

  const formatWeight = (weight: number) =>
    `${weight.toLocaleString("en-CA", { maximumFractionDigits: 2 })} ${unit}`;

  return (
    <>
      <YardHeading eyebrow="LUMBER MEASUREMENT" title="Weight calculator"
        description="Estimate lumber weight using dry-basis moisture measurements." />
      <section className="yard-panel">
        <form className="yard-form" onSubmit={calculate}>
          <label>
            Product
            <select value={productId} onChange={(event) => { setProductId(event.target.value); setResult(null); setError(""); }} required disabled={loading || !!productsError}>
              <option value="">{loading ? "Loading products…" : "Select a product"}</option>
              {products.map((item) => <option key={item.id} value={item.id}>{item.id} — {item.name}</option>)}
            </select>
          </label>
          {productsError && <p role="alert" className="yard-form-error">{productsError}</p>}
          {product && <p>Target moisture: {hasTarget ? `${target}%` : "Not configured. Ask an administrator to set it."}</p>}
          <div className="yard-form-grid">
            <label>
              Measured weight
              <input type="number" min="0" step="any" required value={measuredWeight}
                onChange={(event) => { setMeasuredWeight(event.target.value); setResult(null); }} />
            </label>
            <label>
              Weight unit
              <select value={unit} onChange={(event) => { setUnit(event.target.value); setResult(null); }}>
                <option value="kg">kg</option><option value="lb">lb</option>
              </select>
            </label>
            <label>
              Current moisture (%)
              <input type="number" min="0" step="any" required value={moistureContent}
                onChange={(event) => { setMoistureContent(event.target.value); setResult(null); }} />
            </label>
          </div>
          {error && <p role="alert" className="yard-form-error">{error}</p>}
          <div className="yard-form-actions"><button className="yard-button" type="submit" disabled={!hasTarget}>Calculate</button></div>
          {result && <div role="status">
            <p>Estimated dry weight: <strong>{formatWeight(result.dryWeight)}</strong></p>
            <p>Estimated water weight: <strong>{formatWeight(result.waterWeight)}</strong></p>
            <p>Moisture-adjusted weight: <strong>{formatWeight(result.adjustedWeight)}</strong></p>
            <p>Use the actual measured weight for handling and transportation. Results are not saved yet.</p>
          </div>}
        </form>
      </section>
    </>
  );
}

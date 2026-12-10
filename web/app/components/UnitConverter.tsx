import { useEffect, useState } from "react";
import { ArrowLeftRight, Calculator } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";
import {
  CONCENTRATION_UNITS,
  MASS_UNITS,
  VOLUME_UNITS,
  convertMass,
  convertVolume,
  formatResult,
  mgToMl,
  type ConcentrationUnit,
  type MassUnit,
  type VolumeUnit,
} from "~/utils/unitConversions";

type Tab = "volume" | "weight" | "dose";

interface UnitConverterProps {
  visible: boolean;
  onClose: () => void;
  onApply?: (formattedValue: string) => void;
}

interface ChipsProps<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}

function Chips<T extends string>({ options, value, onChange }: ChipsProps<T>) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const selected = opt === value;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              "px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
              selected
                ? "bg-bramble text-white border-bramble"
                : "bg-background text-foreground border-input hover:bg-accent"
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function UnitConverter({
  visible,
  onClose,
  onApply,
}: UnitConverterProps) {
  const [tab, setTab] = useState<Tab>("volume");

  // Volume state
  const [volInput, setVolInput] = useState("");
  const [volFrom, setVolFrom] = useState<VolumeUnit>("oz");
  const [volTo, setVolTo] = useState<VolumeUnit>("mL");

  // Mass state
  const [massInput, setMassInput] = useState("");
  const [massFrom, setMassFrom] = useState<MassUnit>("g");
  const [massTo, setMassTo] = useState<MassUnit>("mg");

  // Dose state
  const [doseMg, setDoseMg] = useState("");
  const [doseConc, setDoseConc] = useState("");
  const [doseUnit, setDoseUnit] = useState<ConcentrationUnit>("mg/mL");

  useEffect(() => {
    if (!visible) {
      setVolInput("");
      setMassInput("");
      setDoseMg("");
      setDoseConc("");
    }
  }, [visible]);

  const volNum = parseFloat(volInput);
  const volResult =
    !isNaN(volNum) && volInput.trim() !== ""
      ? convertVolume(volNum, volFrom, volTo)
      : NaN;
  const volResultStr = formatResult(volResult);

  const massNum = parseFloat(massInput);
  const massResult =
    !isNaN(massNum) && massInput.trim() !== ""
      ? convertMass(massNum, massFrom, massTo)
      : NaN;
  const massResultStr = formatResult(massResult);

  const doseMgNum = parseFloat(doseMg);
  const doseConcNum = parseFloat(doseConc);
  const doseResult =
    !isNaN(doseMgNum) &&
    !isNaN(doseConcNum) &&
    doseMg.trim() !== "" &&
    doseConc.trim() !== ""
      ? mgToMl(doseMgNum, doseConcNum, doseUnit)
      : NaN;
  const doseResultStr = formatResult(doseResult);

  const swapVolume = () => {
    setVolFrom(volTo);
    setVolTo(volFrom);
  };
  const swapMass = () => {
    setMassFrom(massTo);
    setMassTo(massFrom);
  };

  const apply = () => {
    if (!onApply) return;
    if (tab === "volume" && volResultStr) {
      onApply(`${volResultStr} ${volTo}`);
      onClose();
    } else if (tab === "weight" && massResultStr) {
      onApply(`${massResultStr} ${massTo}`);
      onClose();
    } else if (tab === "dose" && doseResultStr) {
      onApply(`${doseResultStr} mL`);
      onClose();
    }
  };

  const activeResult =
    tab === "volume"
      ? volResultStr
      : tab === "weight"
        ? massResultStr
        : doseResultStr;

  return (
    <Dialog open={visible} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-bramble" />
            Unit Converter
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-1 rounded-md border p-1 bg-muted/30">
          {(["volume", "weight", "dose"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "py-1.5 text-sm font-medium rounded-sm capitalize transition-colors",
                tab === t
                  ? "bg-bramble text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "volume" && (
          <div className="space-y-3">
            <div>
              <Label htmlFor="vol-input">Amount</Label>
              <Input
                id="vol-input"
                type="number"
                inputMode="decimal"
                placeholder="e.g., 13"
                value={volInput}
                onChange={(e) => setVolInput(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-2 block">From</Label>
              <Chips options={VOLUME_UNITS} value={volFrom} onChange={setVolFrom} />
            </div>
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={swapVolume}
              >
                <ArrowLeftRight className="h-4 w-4" />
                Swap
              </Button>
            </div>
            <div>
              <Label className="mb-2 block">To</Label>
              <Chips options={VOLUME_UNITS} value={volTo} onChange={setVolTo} />
            </div>
          </div>
        )}

        {tab === "weight" && (
          <div className="space-y-3">
            <div>
              <Label htmlFor="mass-input">Amount</Label>
              <Input
                id="mass-input"
                type="number"
                inputMode="decimal"
                placeholder="e.g., 250"
                value={massInput}
                onChange={(e) => setMassInput(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-2 block">From</Label>
              <Chips options={MASS_UNITS} value={massFrom} onChange={setMassFrom} />
            </div>
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={swapMass}
              >
                <ArrowLeftRight className="h-4 w-4" />
                Swap
              </Button>
            </div>
            <div>
              <Label className="mb-2 block">To</Label>
              <Chips options={MASS_UNITS} value={massTo} onChange={setMassTo} />
            </div>
          </div>
        )}

        {tab === "dose" && (
          <div className="space-y-3">
            <div>
              <Label htmlFor="dose-mg">Dose (mg)</Label>
              <Input
                id="dose-mg"
                type="number"
                inputMode="decimal"
                placeholder="e.g., 5"
                value={doseMg}
                onChange={(e) => setDoseMg(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="dose-conc">Concentration</Label>
              <Input
                id="dose-conc"
                type="number"
                inputMode="decimal"
                placeholder="e.g., 22.7 or 2.27"
                value={doseConc}
                onChange={(e) => setDoseConc(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-2 block">Concentration unit</Label>
              <Chips
                options={CONCENTRATION_UNITS}
                value={doseUnit}
                onChange={setDoseUnit}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Tip: 1% w/v = 10 mg/mL (e.g., Baytril 2.27% = 22.7 mg/mL)
            </p>
          </div>
        )}

        <div className="rounded-md border bg-secondary/40 p-3">
          <div className="text-xs text-muted-foreground mb-1">Result</div>
          <div className="text-2xl font-semibold">
            {activeResult ? (
              <>
                {activeResult}{" "}
                <span className="text-base font-normal text-muted-foreground">
                  {tab === "volume" ? volTo : tab === "weight" ? massTo : "mL"}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground text-base font-normal">
                Enter values above
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Close
          </Button>
          {onApply && (
            <Button
              type="button"
              onClick={apply}
              disabled={!activeResult}
              className="flex-1 bg-bramble hover:bg-bramble-dark text-white"
            >
              Apply
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

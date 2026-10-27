import { For, Show, splitProps, type JSX, type ParentProps } from "solid-js";
import * as SelectPrimitive from "@kobalte/core/select";
import * as CheckboxPrimitive from "@kobalte/core/checkbox";
import * as SwitchPrimitive from "@kobalte/core/switch";
import * as SliderPrimitive from "@kobalte/core/slider";
import * as RadioGroupPrimitive from "@kobalte/core/radio-group";
import * as AccordionPrimitive from "@kobalte/core/accordion";
import { Check, ChevronDown } from "lucide-solid";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Select (convenience wrapper)
// ---------------------------------------------------------------------------
export interface SelectOption {
  value: string;
  label: string;
}

export function Select(props: {
  options: (string | SelectOption)[];
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  class?: string;
  contentClass?: string;
  id?: string;
  disabled?: boolean;
  /** Optional custom renderer for each option label (e.g. color swatches). */
  renderOption?: (option: SelectOption) => JSX.Element;
}) {
  const normalized = () => props.options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const selected = () => normalized().find((o) => o.value === props.value) ?? null;
  const render = (o: SelectOption) => (props.renderOption ? props.renderOption(o) : o.label);

  return (
    <SelectPrimitive.Root<SelectOption>
      options={normalized()}
      optionValue="value"
      optionTextValue="label"
      value={selected()}
      onChange={(o) => o && props.onChange(o.value)}
      placeholder={props.placeholder}
      disabled={props.disabled}
      itemComponent={(itemProps) => (
        <SelectPrimitive.Item
          item={itemProps.item}
          class="relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
        >
          <SelectPrimitive.ItemIndicator class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
            <Check class="h-4 w-4" />
          </SelectPrimitive.ItemIndicator>
          <SelectPrimitive.ItemLabel>{render(itemProps.item.rawValue)}</SelectPrimitive.ItemLabel>
        </SelectPrimitive.Item>
      )}
    >
      <SelectPrimitive.Trigger
        id={props.id}
        class={cn(
          "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 cursor-pointer",
          props.class,
        )}
      >
        <SelectPrimitive.Value<SelectOption> class="data-[placeholder-shown]:text-muted-foreground">
          {(state) => render(state.selectedOption())}
        </SelectPrimitive.Value>
        <SelectPrimitive.Icon>
          <ChevronDown class="h-4 w-4 opacity-50" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          class={cn(
            "relative z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md animate-in fade-in-80",
            props.contentClass,
          )}
        >
          <SelectPrimitive.Listbox class="max-h-72 overflow-y-auto p-1" />
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// Checkbox
// ---------------------------------------------------------------------------
export function Checkbox(
  props: ParentProps<{ checked: boolean; onChange: (checked: boolean) => void; id?: string; class?: string; labelClass?: string; disabled?: boolean }>,
) {
  return (
    <CheckboxPrimitive.Root
      checked={props.checked}
      onChange={props.onChange}
      disabled={props.disabled}
      id={props.id}
      class={cn("inline-flex items-center gap-2", props.class)}
    >
      <CheckboxPrimitive.Input class="peer" />
      <CheckboxPrimitive.Control class="h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[checked]:bg-primary data-[checked]:text-primary-foreground cursor-pointer">
        <CheckboxPrimitive.Indicator class="flex items-center justify-center text-current">
          <Check class="h-4 w-4" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Control>
      <Show when={props.children}>
        <CheckboxPrimitive.Label class={cn("cursor-pointer select-none text-sm", props.labelClass)}>
          {props.children}
        </CheckboxPrimitive.Label>
      </Show>
    </CheckboxPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// Switch
// ---------------------------------------------------------------------------
export function Switch(props: { checked: boolean; onChange: (checked: boolean) => void; id?: string; class?: string; disabled?: boolean }) {
  return (
    <SwitchPrimitive.Root
      checked={props.checked}
      onChange={props.onChange}
      disabled={props.disabled}
      id={props.id}
      class={cn("inline-flex items-center", props.class)}
    >
      <SwitchPrimitive.Input class="peer" />
      <SwitchPrimitive.Control class="inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-input transition-colors peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[checked]:bg-primary">
        <SwitchPrimitive.Thumb class="pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform data-[checked]:translate-x-5" />
      </SwitchPrimitive.Control>
    </SwitchPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// Slider (single value)
// ---------------------------------------------------------------------------
export function Slider(props: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  class?: string;
  id?: string;
}) {
  return (
    <SliderPrimitive.Root
      value={[props.value]}
      minValue={props.min ?? 0}
      maxValue={props.max ?? 100}
      step={props.step ?? 1}
      onChange={(v) => props.onChange?.(v[0])}
      onChangeEnd={(v) => props.onChangeEnd?.(v[0])}
      id={props.id}
      class={cn("relative flex w-full touch-none select-none items-center", props.class)}
    >
      <SliderPrimitive.Track class="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
        <SliderPrimitive.Fill class="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb class="top-[-6px] block h-5 w-5 cursor-pointer rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        <SliderPrimitive.Input />
      </SliderPrimitive.Thumb>
    </SliderPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// Radio group
// ---------------------------------------------------------------------------
export function RadioGroup(props: ParentProps<{ value: string; onChange: (value: string) => void; class?: string }>) {
  return (
    <RadioGroupPrimitive.Root value={props.value} onChange={props.onChange} class={cn("grid gap-2", props.class)}>
      {props.children}
    </RadioGroupPrimitive.Root>
  );
}

export function RadioGroupItem(props: ParentProps<{ value: string; class?: string; labelClass?: string }>) {
  return (
    <RadioGroupPrimitive.Item value={props.value} class={cn("flex items-center gap-2", props.class)}>
      <RadioGroupPrimitive.ItemInput class="peer" />
      <RadioGroupPrimitive.ItemControl class="flex aspect-square h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-primary text-primary ring-offset-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">
        <RadioGroupPrimitive.ItemIndicator class="h-2.5 w-2.5 rounded-full bg-current" />
      </RadioGroupPrimitive.ItemControl>
      <Show when={props.children}>
        <RadioGroupPrimitive.ItemLabel class={cn("cursor-pointer text-sm", props.labelClass)}>
          {props.children}
        </RadioGroupPrimitive.ItemLabel>
      </Show>
    </RadioGroupPrimitive.Item>
  );
}

// ---------------------------------------------------------------------------
// Accordion
// ---------------------------------------------------------------------------
export function Accordion(props: ParentProps<{ class?: string; multiple?: boolean; defaultValue?: string[]; collapsible?: boolean }>) {
  return (
    <AccordionPrimitive.Root
      class={props.class}
      multiple={props.multiple}
      collapsible={props.collapsible ?? true}
      defaultValue={props.defaultValue}
    >
      {props.children}
    </AccordionPrimitive.Root>
  );
}

export function AccordionItem(props: ParentProps<{ value: string; class?: string }>) {
  return (
    <AccordionPrimitive.Item value={props.value} class={cn("border-b", props.class)}>
      {props.children}
    </AccordionPrimitive.Item>
  );
}

export function AccordionTrigger(props: ParentProps<{ class?: string }>) {
  return (
    <AccordionPrimitive.Header class="flex">
      <AccordionPrimitive.Trigger
        class={cn(
          "flex flex-1 cursor-pointer items-center justify-between py-4 font-medium transition-all hover:underline [&[data-expanded]>svg]:rotate-180",
          props.class,
        )}
      >
        {props.children}
        <ChevronDown class="h-4 w-4 shrink-0 transition-transform duration-200" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent(props: ParentProps<{ class?: string }>) {
  return (
    <AccordionPrimitive.Content class="overflow-hidden text-sm transition-all data-[closed]:animate-accordion-up data-[expanded]:animate-accordion-down">
      <div class={cn("pb-4 pt-0", props.class)}>{props.children}</div>
    </AccordionPrimitive.Content>
  );
}

// ---------------------------------------------------------------------------
// Avatar (image with initial fallback)
// ---------------------------------------------------------------------------
export function Avatar(props: { src?: string | null; alt?: string; fallback: string; class?: string; fallbackClass?: string }) {
  return (
    <span class={cn("relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full", props.class)}>
      <Show
        when={props.src}
        fallback={
          <span class={cn("flex h-full w-full items-center justify-center rounded-full bg-muted", props.fallbackClass)}>
            {props.fallback}
          </span>
        }
      >
        <img src={props.src!} alt={props.alt ?? ""} class="aspect-square h-full w-full object-cover" />
      </Show>
    </span>
  );
}

/** Scrollable region with themed scrollbar (native overflow). */
export function ScrollArea(props: ParentProps<{ class?: string }>) {
  return <div class={cn("relative overflow-y-auto", props.class)}>{props.children}</div>;
}

export { For };

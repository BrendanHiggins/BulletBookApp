import { splitProps, Show, type JSX, type ParentProps } from "solid-js";
import * as DialogPrimitive from "@kobalte/core/dialog";
import * as AlertDialogPrimitive from "@kobalte/core/alert-dialog";
import * as DropdownMenuPrimitive from "@kobalte/core/dropdown-menu";
import * as TooltipPrimitive from "@kobalte/core/tooltip";
import { Check, X } from "lucide-solid";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

type ClassProps = ParentProps<{ class?: string }>;
type DivProps = JSX.HTMLAttributes<HTMLDivElement>;

const overlayClass =
  "fixed inset-0 z-50 bg-black/80 data-[expanded]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[expanded]:fade-in-0";
const contentClass =
  "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[expanded]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[expanded]:fade-in-0 data-[closed]:zoom-out-95 data-[expanded]:zoom-in-95 sm:rounded-lg";

// ---------------------------------------------------------------------------
// Dialog
// ---------------------------------------------------------------------------
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;

export function DialogContent(props: ClassProps & { hideClose?: boolean; onOpenAutoFocus?: (e: Event) => void }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay class={overlayClass} />
      <DialogPrimitive.Content class={cn(contentClass, props.class)} onOpenAutoFocus={props.onOpenAutoFocus}>
        {props.children}
        <Show when={!props.hideClose}>
          <DialogPrimitive.CloseButton class="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none cursor-pointer">
            <X class="h-4 w-4" />
            <span class="sr-only">Close</span>
          </DialogPrimitive.CloseButton>
        </Show>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader(props: DivProps) {
  const [local, rest] = splitProps(props, ["class"]);
  return <div class={cn("flex flex-col space-y-1.5 text-center sm:text-left", local.class)} {...rest} />;
}
export function DialogFooter(props: DivProps) {
  const [local, rest] = splitProps(props, ["class"]);
  return <div class={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", local.class)} {...rest} />;
}
export function DialogTitle(props: ClassProps) {
  return (
    <DialogPrimitive.Title class={cn("text-lg font-semibold leading-none tracking-tight", props.class)}>
      {props.children}
    </DialogPrimitive.Title>
  );
}
export function DialogDescription(props: ClassProps) {
  return (
    <DialogPrimitive.Description class={cn("text-sm text-muted-foreground", props.class)}>
      {props.children}
    </DialogPrimitive.Description>
  );
}

// ---------------------------------------------------------------------------
// Alert dialog
// ---------------------------------------------------------------------------
export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export function AlertDialogContent(props: ClassProps) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay class={overlayClass} />
      <AlertDialogPrimitive.Content class={cn(contentClass, props.class)}>{props.children}</AlertDialogPrimitive.Content>
    </AlertDialogPrimitive.Portal>
  );
}
export const AlertDialogHeader = DialogHeader;
export const AlertDialogFooter = DialogFooter;
export function AlertDialogTitle(props: ClassProps) {
  return (
    <AlertDialogPrimitive.Title class={cn("text-lg font-semibold", props.class)}>{props.children}</AlertDialogPrimitive.Title>
  );
}
export function AlertDialogDescription(props: ClassProps) {
  return (
    <AlertDialogPrimitive.Description class={cn("text-sm text-muted-foreground", props.class)}>
      {props.children}
    </AlertDialogPrimitive.Description>
  );
}
/** Closes the dialog. */
export function AlertDialogCancel(props: ClassProps) {
  return (
    <AlertDialogPrimitive.CloseButton class={cn(buttonVariants({ variant: "outline" }), "mt-2 sm:mt-0", props.class)}>
      {props.children ?? "Cancel"}
    </AlertDialogPrimitive.CloseButton>
  );
}
/** Runs onClick, then closes the dialog. */
export function AlertDialogAction(props: ClassProps & { onClick?: () => void; destructive?: boolean }) {
  return (
    <AlertDialogPrimitive.CloseButton
      class={cn(buttonVariants({ variant: props.destructive ? "destructive" : "default" }), props.class)}
      onClick={() => props.onClick?.()}
    >
      {props.children}
    </AlertDialogPrimitive.CloseButton>
  );
}

// ---------------------------------------------------------------------------
// Dropdown menu
// ---------------------------------------------------------------------------
export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;

export function DropdownMenuContent(props: ClassProps) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        class={cn(
          "z-50 min-w-[8rem] max-h-[var(--kb-popper-content-available-height)] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md origin-[var(--kb-menu-content-transform-origin)] data-[expanded]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[expanded]:fade-in-0 data-[closed]:zoom-out-95 data-[expanded]:zoom-in-95",
          props.class,
        )}
      >
        {props.children}
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  );
}

const itemClass =
  "relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export function DropdownMenuItem(props: ClassProps & { onSelect?: () => void; disabled?: boolean; closeOnSelect?: boolean }) {
  return (
    <DropdownMenuPrimitive.Item
      class={cn(itemClass, props.class)}
      onSelect={props.onSelect}
      disabled={props.disabled}
      closeOnSelect={props.closeOnSelect}
    >
      {props.children}
    </DropdownMenuPrimitive.Item>
  );
}

export function DropdownMenuCheckboxItem(
  props: ClassProps & { checked?: boolean; onChange?: (checked: boolean) => void; closeOnSelect?: boolean },
) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      class={cn(itemClass, "pl-8 pr-2", props.class)}
      checked={props.checked}
      onChange={props.onChange}
      closeOnSelect={props.closeOnSelect ?? false}
    >
      <span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check class="h-4 w-4" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {props.children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

export function DropdownMenuLabel(props: ClassProps) {
  return <div class={cn("px-2 py-1.5 text-sm font-semibold", props.class)}>{props.children}</div>;
}

export function DropdownMenuSeparator(props: { class?: string }) {
  return <DropdownMenuPrimitive.Separator class={cn("-mx-1 my-1 h-px border-none bg-muted", props.class)} />;
}

// ---------------------------------------------------------------------------
// Tooltip
// ---------------------------------------------------------------------------
export function Tooltip(props: ParentProps<{ content: JSX.Element; class?: string; triggerClass?: string }>) {
  return (
    <TooltipPrimitive.Root openDelay={300} gutter={6}>
      <TooltipPrimitive.Trigger as="span" class={cn("inline-flex", props.triggerClass)}>
        {props.children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          class={cn(
            "z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95",
            props.class,
          )}
        >
          {props.content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

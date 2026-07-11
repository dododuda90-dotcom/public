---
name: Radix Select shows placeholder with async form values
description: shadcn/Radix Select trigger renders the placeholder (not the selected label) when a react-hook-form value is populated after mount; fix by remounting via key.
---

# Radix Select + async-populated form value

**Symptom:** A shadcn/Radix `<Select>` bound to a react-hook-form field shows its
placeholder text instead of the selected item's label, even though the form value
is correct (confirmed because value-dependent conditionals downstream behave as if
the value is set).

**Root cause:** The Radix `SelectValue` resolves the trigger label from the matching
`SelectItem` **at mount**. When the value is set *after* mount — via `form.reset(...)`,
`form.setValue(...)`, or the `values` prop fed by fetched data (e.g. `useGetSettings`) —
the trigger text does not re-resolve. A value that never changes from its mount-time
default (e.g. currency defaulting to `EUR` and the fetched value is also `EUR`) looks
fine, which masks the bug until the fetched value differs from the default.

**Fix:** Key the Select on its resolved value so it remounts with the value as its
initial internal state (the well-supported mount-with-value path):

```tsx
<Select key={field.value} onValueChange={field.onChange} value={field.value}>
```

**Why:** Converts the unreliable "change value after mount" path into the reliable
"mount already holding the value" path. Remount happens once per selection, which is
harmless (the dropdown closes on select anyway).

**How to apply:** Any Select whose value originates from async/fetched data or is set
in an effect. Selects that only mount *after* their data is already loaded (e.g. an
edit form revealed by a button click once the record is in state) do not need this.

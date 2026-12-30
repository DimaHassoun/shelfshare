import { useState, type ComponentProps } from "react";
import FormField from "./FormField.tsx";

type Props = Omit<ComponentProps<typeof FormField>, "type" | "action"> & {
  /** Names the Show/Hide button. Defaults to the label. */
  toggleName?: string;
};

/** A password input with its own Show/Hide button. */
export default function PasswordField({ toggleName, ...props }: Props) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <FormField {...props} type={isVisible ? "text" : "password"}
      action={
        <button type="button" aria-label={`${isVisible ? "Hide" : "Show"} ${toggleName ?? props.label.toLowerCase()}`}
          onClick={() => setIsVisible((visible) => !visible)}>
          {isVisible ? "Hide" : "Show"}
        </button>
      } />
  );
}
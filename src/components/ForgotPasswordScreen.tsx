import { useState } from "react";
import { EMAIL_PATTERN } from "../lib/validation";
import AuthLayout, {
  Field,
  PrimaryButton,
  TextButton,
} from "./AuthLayout";

type Props = {
  onSubmit: (email: string) => Promise<void>;
  onBack: () => void;
};

export default function ForgotPasswordScreen({ onSubmit, onBack }: Props) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const value = email.trim();
    if (!value) {
      setError("Please enter your email.");
      return;
    }
    if (!EMAIL_PATTERN.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await onSubmit(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a code to reset it."
      footer={<TextButton label="Back to log in" onPress={onBack} />}
    >
      <Field
        label="Email"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setError(undefined);
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        error={error}
      />

      <PrimaryButton label="Send code" onPress={submit} busy={busy} />
    </AuthLayout>
  );
}

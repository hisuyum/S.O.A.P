import { useState } from "react";
import { isValidCode, validatePassword } from "../lib/validation";
import AuthLayout, {
  Field,
  PrimaryButton,
  TextButton,
} from "./AuthLayout";

type Props = {
  email: string;
  onSubmit: (code: string, password: string) => Promise<void>;
  onBack: () => void;
};

type Errors = { code?: string; password?: string; form?: string };

export default function ResetPasswordScreen({
  email,
  onSubmit,
  onBack,
}: Props) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: Errors = {};
    if (!isValidCode(code)) next.code = "Enter the code from your email.";
    const passwordError = validatePassword(password);
    if (passwordError) next.password = passwordError;
    setErrors(next);
    if (next.code || next.password) return;

    setBusy(true);
    try {
      await onSubmit(code, password);
    } catch (e) {
      setErrors({
        code: e instanceof Error ? e.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle={`We sent a code to ${email}. Enter it with your new password.`}
      footer={<TextButton label="Back to log in" onPress={onBack} />}
    >
      <Field
        label="Code"
        value={code}
        onChangeText={(v) => {
          setCode(v.replace(/\D/g, ""));
          setErrors((e) => ({ ...e, code: undefined }));
        }}
        placeholder="Enter the code"
        keyboardType="number-pad"
        maxLength={10}
        error={errors.code}
      />

      <Field
        label="New password"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setErrors((e) => ({ ...e, password: undefined }));
        }}
        placeholder="Create a new password"
        secureToggle
        error={errors.password}
      />

      <PrimaryButton label="Update password" onPress={submit} busy={busy} />
    </AuthLayout>
  );
}

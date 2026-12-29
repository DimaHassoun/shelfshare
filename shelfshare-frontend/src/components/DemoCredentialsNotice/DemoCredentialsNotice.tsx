import { useAppSelector } from "../../Store/hooks.ts";
import { selectAuthUser } from "../../Store/sliceAuth.ts";
import { readDemoCredentials } from "../../utils/demoCredentials.ts";

/** Shows the temporary login, only to the account it belongs to. */
export default function DemoCredentialsNotice() {
  const username = useAppSelector(selectAuthUser)?.username;
  const credentials = readDemoCredentials();
  if (!credentials || credentials.email.split("@")[0] !== username) return null;

  return (
    <details style={{ marginBottom: "1rem" }}>
      <summary>Your temporary demo login</summary>
      <p>Email: <code>{credentials.email}</code></p>
      {credentials.password && <p>Password: <code>{credentials.password}</code></p>}
    </details>
  );
}
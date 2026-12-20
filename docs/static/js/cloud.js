"use strict";
// Optional. Only a public project URL and public publishable key may go here.
const cloudConfig = { url: "", publishableKey: "" };
let client;
const returnURL = new URL("./", location.href).href;
async function cloudView() {
  if (!cloudConfig.url || !cloudConfig.publishableKey) {
    modal(
      "Cloud sync",
      "<p>" +
        t(
          "Cloud sign-in is not configured. Use a local profile or transfer a backup between devices.",
        ) +
        "</p>" +
        btn("close", "check", "Close", "soft"),
    );
    return;
  }
  await lib("supabase");
  if (!client)
    client = supabase.createClient(
      cloudConfig.url,
      cloudConfig.publishableKey,
      {
        auth: {
          flowType: "pkce",
          storageKey: "ecorecover-auth",
          detectSessionInUrl: true,
        },
      },
    );
  const session = (await client.auth.getSession()).data.session;
  const actions = session
    ? [
        ["push", "Upload encrypted profile"],
        ["pull", "Restore encrypted profile"],
        ["resetPassword", "Change password"],
        ["logout", "Sign out"],
        ["eraseCloud", "Delete cloud account"],
      ]
    : [
        ["login", "Sign in"],
        ["register", "Create account"],
        ["google", "Google"],
        ["reset", "Reset password"],
      ];
  modal(
    "Cloud sync",
    '<form class="stack" id="cloudForm">' +
      (session
        ? "<b>" +
          esc(session.user.email) +
          "</b><small>" +
          t("Sign in to a local profile before transferring encrypted data.") +
          "</small>"
        : field(
            "Email",
            '<input id="email" type="email" autocomplete="email">',
          )) +
      field(
        "Password (10+ characters)",
        '<input type="password" id="pass" autocomplete="off" minlength="10">',
      ) +
      "<small>" +
      t("To restore, enter the original local profile password.") +
      '</small><p role="status" id="message"></p>' +
      actions
        .map(
          ([k, label]) =>
            '<button class="soft" value="' + k + '">' + t(label) + "</button>",
        )
        .join("") +
      "</form>",
  );
  $("#cloudForm").onsubmit = async (e) => {
    e.preventDefault();
    const action = e.submitter.value,
      account = {
        email: $("#email")?.value.trim(),
        password: $("#pass").value,
      },
      auth = client.auth,
      msg = $("#message"),
      form = e.target;
    const requireOK = async (request) => {
      const { data, error } = await request;
      if (error) throw error;
      return data;
    };
    [...form.querySelectorAll("button")].forEach((b) => (b.disabled = true));
    try {
      if (
        ["login", "register", "resetPassword", "pull"].includes(action) &&
        account.password.length < 10
      )
        throw Error();
      switch (action) {
        case "login":
          await requireOK(auth.signInWithPassword(account));
          return cloudView();
        case "register":
          await requireOK(
            auth.signUp({
              ...account,
              options: { emailRedirectTo: returnURL },
            }),
          );
          msg.textContent = t("Check your email.");
          break;
        case "google":
          await requireOK(
            auth.signInWithOAuth({
              provider: "google",
              options: { redirectTo: returnURL },
            }),
          );
          break;
        case "reset":
          await requireOK(
            auth.resetPasswordForEmail(account.email, {
              redirectTo: returnURL,
            }),
          );
          msg.textContent = t("Check your email.");
          break;
        case "resetPassword":
          await requireOK(auth.updateUser({ password: account.password }));
          msg.textContent = t("Saved");
          break;
        case "logout":
          await requireOK(auth.signOut());
          closeSheet();
          break;
        case "eraseCloud":
          if (
            confirm(t("Delete cloud account") + "?") &&
            confirm(t("This cannot be undone. Continue?"))
          ) {
            await requireOK(client.rpc("delete_my_eco_account"));
            await auth.signOut({ scope: "local" });
            closeSheet();
          }
          break;
        case "push":
          if (!secret || locked || revision !== localStorage.getItem(key))
            throw Error();
          if (confirm(t("Replace cloud backup with this encrypted profile?"))) {
            await requireOK(
              client
                .from("eco_backups")
                .upsert({ owner: session.user.id, payload: revision }),
            );
            msg.textContent = t("Saved");
          }
          break;
        case "pull": {
          if (!secret) throw Error();
          const ownerKey = key,
            previous = revision;
          const row = await requireOK(
            client
              .from("eco_backups")
              .select("payload")
              .eq("owner", session.user.id)
              .single(),
          );
          const opened = await unseal(row.payload, account.password);
          if (key !== ownerKey || previous !== revision) throw Error();
          if (
            confirm(t("Replace current data with this backup?")) &&
            (await update((d) => Object.assign(d, opened.data)))
          )
            resetView();
          break;
        }
      }
    } catch {
      msg.textContent = t("Action unavailable. Please try again.");
    } finally {
      form.reset();
      [...form.querySelectorAll("button")].forEach((b) => (b.disabled = false));
    }
  };
}

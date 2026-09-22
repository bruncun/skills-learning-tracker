function uniqueEmail(label: string) {
  return `${label}-${Cypress._.random(1_000_000, 9_999_999)}@example.test`;
}

function signInByMagicLink(email: string) {
  cy.visit("/dashboard");
  cy.location("pathname").should("eq", "/sign-in");
  cy.get("#email").type(email);
  cy.contains("button", "Continue with email").click();
  cy.contains("[role=status]", "Your sign-in link is on its way.").should("be.visible");
  cy.getCookies().should((cookies) => {
    const verifier = cookies.find((cookie) => cookie.name.includes("code-verifier"));
    expect(verifier, "PKCE verifier cookie").to.not.equal(undefined);
    expect(verifier?.secure, "PKCE verifier cookie must work over local HTTP").to.equal(false);
  });
  cy.task<string>("magicLinkFor", email).then((link) => cy.visit(link));
  cy.getCookies().should((cookies) => {
    expect(
      cookies.some(
        (cookie) => cookie.name.includes("auth-token") && !cookie.name.includes("code-verifier"),
      ),
      "authenticated session cookie",
    ).to.equal(true);
  });
  cy.location("pathname").should("eq", "/dashboard");
}

function skillMetrics(name: string, totalHours: string) {
  cy.contains("h2", name)
    .closest("li")
    .within(() => {
      cy.get("p").first().should("have.text", `${totalHours}hrs`);
      cy.get('[role="progressbar"]').should("have.attr", "aria-label", `${name}: No goal set`);
    });
}

describe("authenticated dashboard", () => {
  it("redirects anonymous users, completes magic-link sign-in, and supports persisted CRUD", () => {
    const email = uniqueEmail("dashboard");
    const originalName = `E2E skill ${Cypress._.random(1_000, 9_999)}`;
    const updatedName = `${originalName} updated`;

    signInByMagicLink(email);
    cy.get("h1").should("have.text", "Dashboard");
    cy.injectAxe();
    cy.checkA11y();

    cy.contains("button", "Add skill").click();
    cy.get("#skill-name").type(originalName);
    cy.contains("button", "Save").click();
    cy.contains("h2", originalName).should("be.visible");
    cy.reload();
    cy.contains("h2", originalName).should("be.visible");

    cy.contains("h2", originalName)
      .closest("li")
      .find(`button[aria-label="Edit ${originalName}"]`)
      .click();
    cy.get("#skill-name").clear().type(updatedName);
    cy.contains("button", "Save").click();
    cy.contains("h2", updatedName).should("be.visible");

    cy.contains("h2", updatedName)
      .closest("li")
      .find(`button[aria-label="Edit ${updatedName}"]`)
      .click();
    cy.contains("button", "Delete").click();
    cy.contains("button", "Delete skill").click();
    cy.contains("h2", updatedName).should("not.exist");
    cy.reload();
    cy.contains("h2", updatedName).should("not.exist");

    cy.contains("button", "Sign out").click();
    cy.location("pathname").should("eq", "/sign-in");
    cy.visit("/dashboard");
    cy.location("pathname").should("eq", "/sign-in");
  });

  it("does not show one user’s skills to another user", () => {
    const firstEmail = uniqueEmail("owner");
    const secondEmail = uniqueEmail("other");
    const privateName = `Private skill ${Cypress._.random(1_000, 9_999)}`;

    signInByMagicLink(firstEmail);
    cy.contains("button", "Add skill").click();
    cy.get("#skill-name").type(privateName);
    cy.contains("button", "Save").click();
    cy.contains("h2", privateName).should("be.visible");

    cy.contains("button", "Sign out").click();
    cy.location("pathname").should("eq", "/sign-in");
    signInByMagicLink(secondEmail);
    cy.contains("Add your first skill to start tracking your practice.").should("be.visible");
    cy.contains("h2", privateName).should("not.exist");
  });

  it("persists session create, edit, delete, and refreshed skill metrics", () => {
    const email = uniqueEmail("sessions");
    const skillName = `E2E session skill ${Cypress._.random(1_000, 9_999)}`;

    signInByMagicLink(email);
    cy.contains("button", "Add skill").click();
    cy.get("#skill-name").type(skillName);
    cy.contains("button", "Save").click();
    skillMetrics(skillName, "0");
    cy.contains("h2", "Practice activity").should("be.visible");

    cy.contains("button", "Log session").click();
    cy.get("#session-duration").type("45");
    cy.contains("button", "Save session").click();
    cy.get('[aria-label="Recent sessions"]').contains(skillName).should("be.visible");
    cy.get('[aria-label="Recent sessions"]').contains("45 min").should("be.visible");
    skillMetrics(skillName, "0.75");
    cy.get('[aria-label="Practice heatmap calendar"]')
      .contains("button", "45 minutes")
      .should("be.visible");

    cy.reload();
    cy.get('[aria-label="Recent sessions"]').contains(skillName).should("be.visible");
    skillMetrics(skillName, "0.75");

    cy.get('[aria-label="Recent sessions"]')
      .find(`[aria-label="Edit ${skillName} session"]`)
      .click();
    cy.get("#session-duration").clear().type("1h");
    cy.contains("button", "Save session").click();
    cy.get('[aria-label="Recent sessions"]').contains("1h").should("be.visible");
    skillMetrics(skillName, "1");
    cy.get('[aria-label="Practice heatmap calendar"]')
      .contains("button", "60 minutes")
      .should("be.visible");

    cy.get('[aria-label="Recent sessions"]')
      .find(`[aria-label="Edit ${skillName} session"]`)
      .click();
    cy.contains("button", "Delete").click();
    cy.contains("button", "Delete session").click();
    cy.get('[aria-label="Recent sessions"]').should("not.exist");
    cy.contains("Your logged sessions will appear here.").should("be.visible");
    skillMetrics(skillName, "0");
    cy.contains("No practice activity in this range.").should("be.visible");

    cy.reload();
    cy.get('[aria-label="Recent sessions"]').should("not.exist");
    cy.contains("Your logged sessions will appear here.").should("be.visible");
    skillMetrics(skillName, "0");
  });
});

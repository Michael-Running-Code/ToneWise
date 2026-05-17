const analyzeCurrentEmailButton = document.getElementById("analyzeCurrentEmailButton");
const copySuggestedReplyButton = document.getElementById("copySuggestedReplyButton");
const taskpaneStatus = document.getElementById("taskpaneStatus");
const taskpaneResults = document.getElementById("taskpaneResults");

let latestSuggestedReply = "";
let officeReady = false;

function setTaskpaneStatus(message, isError = false) {
  taskpaneStatus.textContent = message;
  taskpaneStatus.style.color = isError ? "#b91c1c" : "#374151";
}

function setLoading(isLoading) {
  analyzeCurrentEmailButton.disabled = isLoading || !officeReady;
  analyzeCurrentEmailButton.textContent = isLoading ? "Analyzing..." : "Analyze current Outlook email";
}

function renderTaskpaneList(containerId, items) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  (items || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function stripHtmlToText(html) {
  const documentFromHtml = new DOMParser().parseFromString(html || "", "text/html");
  return documentFromHtml.body.textContent.replace(/\s+/g, " ").trim();
}

function getBodyAsync(coercionType) {
  return new Promise((resolve, reject) => {
    const item = Office.context.mailbox.item;

    if (!item || !item.body || !item.body.getAsync) {
      reject(new Error("Open an email message, then run ToneWise again."));
      return;
    }

    item.body.getAsync(coercionType, (result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) {
        resolve(result.value || "");
        return;
      }

      const message = result.error && result.error.message
        ? result.error.message
        : "Outlook could not read this email body.";
      reject(new Error(message));
    });
  });
}

async function readCurrentEmailBody() {
  try {
    const textBody = await getBodyAsync(Office.CoercionType.Text);
    if (textBody.trim()) {
      return textBody.trim();
    }
  } catch (error) {
    // Some Outlook clients may not return text cleanly. Fall back to HTML below.
  }

  const htmlBody = await getBodyAsync(Office.CoercionType.Html);
  const textFromHtml = stripHtmlToText(htmlBody);

  if (!textFromHtml) {
    throw new Error("ToneWise could not find readable text in the current email.");
  }

  return textFromHtml;
}

function renderAnalysis(result) {
  taskpaneResults.classList.remove("hidden");
  document.getElementById("tpSenderObjective").textContent = result.sender_objective || "";
  document.getElementById("tpNextStep").textContent = result.user_next_step || "";
  document.getElementById("tpUrgencyLevel").textContent = result.urgency ? result.urgency.level : "";
  document.getElementById("tpUrgencyReason").textContent = result.urgency ? result.urgency.reason : "";

  renderTaskpaneList("tpConsequencesList", [
    `Reply well: ${result.consequences ? result.consequences.if_reply_well : ""}`,
    `Reply poorly: ${result.consequences ? result.consequences.if_reply_poorly : ""}`,
    `Delay: ${result.consequences ? result.consequences.if_delay : ""}`,
    `Ignore: ${result.consequences ? result.consequences.if_ignore : ""}`,
  ]);
  renderTaskpaneList("tpPeopleAffectedList", result.people_affected || []);

  document.getElementById("tpRelationshipImpactRisk").textContent =
    result.relationship_impact ? result.relationship_impact.risk_level : "";
  document.getElementById("tpRelationshipImpactExplanation").textContent =
    result.relationship_impact ? result.relationship_impact.explanation : "";
  document.getElementById("tpSuggestedReply").textContent = result.suggested_reply || "";

  latestSuggestedReply = result.suggested_reply || "";
  copySuggestedReplyButton.classList.toggle("hidden", !latestSuggestedReply);
}

async function analyzeCurrentEmail() {
  setLoading(true);
  setTaskpaneStatus("Reading the current Outlook email...");

  try {
    const emailContent = await readCurrentEmailBody();

    setTaskpaneStatus("Analyzing...");
    const response = await fetch("/api/analyze-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email_content: emailContent,
        analysis_mode: "full",
      }),
    });

    if (!response.ok) {
      const errorPayload = await response.json().catch(() => ({}));
      throw new Error(errorPayload.detail || "ToneWise could not analyze this email.");
    }

    const result = await response.json();
    renderAnalysis(result);
    setTaskpaneStatus("Analysis complete.");
  } catch (error) {
    setTaskpaneStatus(error.message || "ToneWise could not read or analyze this email.", true);
  } finally {
    setLoading(false);
  }
}

async function copySuggestedReply() {
  if (!latestSuggestedReply) {
    return;
  }

  try {
    await navigator.clipboard.writeText(latestSuggestedReply);
    setTaskpaneStatus("Suggested reply copied.");
  } catch (error) {
    setTaskpaneStatus("Copy failed. Select the suggested reply text and copy it manually.", true);
  }
}

analyzeCurrentEmailButton.addEventListener("click", analyzeCurrentEmail);
copySuggestedReplyButton.addEventListener("click", copySuggestedReply);
setLoading(true);
setTaskpaneStatus("Waiting for Outlook...");

Office.onReady((info) => {
  if (info.host !== Office.HostType.Outlook) {
    setTaskpaneStatus("ToneWise must be opened inside Outlook.", true);
    return;
  }

  officeReady = true;
  setLoading(false);
  setTaskpaneStatus("Open an email, then analyze it.");
});

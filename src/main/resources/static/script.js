
const apiUrl = "/api/assignments";

// Keeps track of the assignment being edited.
let editingAssignmentId = null;

// Calculates and displays overall assignment progress.
function updateProgress(assignments) {
    const total = assignments.length;

    const completed = assignments.filter(function(assignment) {
        return assignment.status === "Completed";
    }).length;

    const inProgress = assignments.filter(function(assignment) {
        return assignment.status === "In Progress";
    }).length;

    const notStarted = assignments.filter(function(assignment) {
        return assignment.status === "Not Started";
    }).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalCount").textContent = total;
    document.getElementById("completedCount").textContent = completed;
    document.getElementById("inProgressCount").textContent = inProgress;
    document.getElementById("notStartedCount").textContent = notStarted;

    document.getElementById("progressPercentage").textContent =
        percentage + "%";

    document.getElementById("progressBar").value = percentage;

    document.getElementById("progressText").textContent =
        completed + " of " + total + " assignments completed";

    const motivationText = document.getElementById("motivationText");

    if (total === 0) {
        motivationText.textContent =
            "Your journey starts here! 🚀";
    } else if (completed === total) {
        motivationText.textContent =
            "You did it! Time to celebrate! 🎉";
    } else if (percentage >= 75) {
        motivationText.textContent =
            "Almost there! Keep going! ✨";
    } else if (percentage >= 50) {
        motivationText.textContent =
            "You're halfway there or beyond! 🌟";
    } else if (percentage > 0) {
        motivationText.textContent =
            "Look at you making progress! 💜";
    } else {
        motivationText.textContent =
            "Every great journey starts with one step! 🌱";
    }
}

// Checks whether an unfinished assignment is overdue.
function isOverdue(assignment) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(
        assignment.deadline + "T00:00:00"
    );

    return deadline < today &&
        assignment.status !== "Completed";
}

// Returns the CSS class for an assignment's status.
function getStatusClass(status) {
    if (status === "Completed") {
        return "completed";
    } else if (status === "In Progress") {
        return "in-progress";
    } else {
        return "not-started";
    }
}

// Returns an icon for each status.
function getStatusIcon(status) {
    if (status === "Completed") {
        return "✓";
    } else if (status === "In Progress") {
        return "✏️";
    } else {
        return "🌱";
    }
}

// Formats the deadline into a readable date.
function formatDeadline(deadline) {
    const date = new Date(deadline + "T00:00:00");

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// Checks the assignment before sending it to the backend.
function validateAssignment(assignment) {
    if (assignment.title === "") {
        alert("Please enter a valid assignment title.");
        document.getElementById("title").focus();
        return false;
    }

    if (assignment.course === "") {
        alert("Please enter a valid course name.");
        document.getElementById("course").focus();
        return false;
    }

    if (!assignment.deadline ||
        Number.isNaN(new Date(assignment.deadline).getTime())) {
        alert("Please select a valid deadline.");
        document.getElementById("deadline").focus();
        return false;
    }

    const validStatuses = [
        "Not Started",
        "In Progress",
        "Completed"
    ];

    if (!validStatuses.includes(assignment.status)) {
        alert("Please select a valid status.");
        return false;
    }

    return true;
}

// Loads assignments from the backend.
async function loadAssignments() {
    const list = document.getElementById("assignmentList");
    const message = document.getElementById("message");

    try {
        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error("Could not load assignments.");
        }

        const assignments = await response.json();

        // Update progress before filtering.
        updateProgress(assignments);

        // Sort assignments by deadline, earliest first.
        assignments.sort(function(a, b) {
            return a.deadline.localeCompare(b.deadline);
        });

        const selectedStatus =
            document.getElementById("statusFilter").value;

        const filteredAssignments = assignments.filter(
            function(assignment) {
                return selectedStatus === "All" ||
                    assignment.status === selectedStatus;
            }
        );

        list.replaceChildren();

        if (assignments.length === 0) {
            message.textContent =
                "🌱 No assignments yet. Add your first assignment!";
            return;
        }

        if (filteredAssignments.length === 0) {
            message.textContent =
                "✨ No assignments match this status.";
            return;
        }

        message.textContent = "";

        // Create a card for each matching assignment.
        filteredAssignments.forEach(function(assignment) {
            const statusClass = getStatusClass(assignment.status);

            const card = document.createElement("div");
            card.className = "assignment " + statusClass;

            const title = document.createElement("h3");
            title.textContent = assignment.title;

            const course = document.createElement("p");
            course.textContent = "📚 " + assignment.course;

            const deadline = document.createElement("p");
            deadline.textContent =
                "📅 " + formatDeadline(assignment.deadline);

            const status = document.createElement("p");
            status.className = "status-badge " + statusClass;
            status.textContent =
                getStatusIcon(assignment.status) +
                " " + assignment.status;

            const description = document.createElement("p");
            description.className = "assignment-description";
            description.textContent = assignment.description || "";

            card.append(title, course, deadline, status);

            if (assignment.description) {
                card.appendChild(description);
            }

            // Highlight overdue assignments.
            if (isOverdue(assignment)) {
                card.classList.add("overdue");

                const warning = document.createElement("p");
                warning.className = "overdue-warning";
                warning.textContent = "⚠ Overdue";

                card.appendChild(warning);
            }

            const actions = document.createElement("div");
            actions.className = "assignment-actions";

            const editButton = document.createElement("button");
            editButton.textContent = "✎ Edit";
            editButton.type = "button";
            editButton.className = "edit-button";

            editButton.addEventListener("click", function() {
                startEditing(assignment);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function() {
                deleteAssignment(assignment.id);
            });

            actions.append(editButton, deleteButton);
            card.appendChild(actions);
            list.appendChild(card);
        });

    } catch (error) {
        // Remove outdated information if loading fails.
        list.replaceChildren();

        message.textContent =
            "Unable to load assignments. Please check the server and try again.";

        document.getElementById("totalCount").textContent = "—";
        document.getElementById("completedCount").textContent = "—";
        document.getElementById("inProgressCount").textContent = "—";
        document.getElementById("notStartedCount").textContent = "—";
        document.getElementById("progressPercentage").textContent = "—";
        document.getElementById("progressBar").value = 0;

        document.getElementById("motivationText").textContent =
            "Progress temporarily unavailable.";

        document.getElementById("progressText").textContent =
            "Unable to refresh assignment progress.";

        console.error(error);
    }
}

// Fills the form with the assignment being edited.
function startEditing(assignment) {
    editingAssignmentId = assignment.id;

    document.getElementById("title").value = assignment.title;
    document.getElementById("course").value = assignment.course;
    document.getElementById("deadline").value = assignment.deadline;

    document.getElementById("description").value =
        assignment.description || "";

    document.getElementById("status").value = assignment.status;

    document.getElementById("formHeading").textContent =
        "Edit Assignment";

    document.getElementById("saveButton").textContent =
        "✓ Save Changes";

    document.getElementById("cancelButton").hidden = false;

    document.getElementById("assignmentForm").scrollIntoView({
        behavior: "smooth"
    });
}

// Returns the form to Add Assignment mode.
function resetForm() {
    document.getElementById("assignmentForm").reset();

    editingAssignmentId = null;

    document.getElementById("formHeading").textContent =
        "Add an Assignment";

    document.getElementById("saveButton").textContent =
        "+ Add Assignment";

    document.getElementById("cancelButton").hidden = true;
}

// Adds a new assignment or updates an existing one.
document.getElementById("assignmentForm").addEventListener(
    "submit", async function(event) {
        event.preventDefault();

        const saveButton = document.getElementById("saveButton");

        if (saveButton.disabled) {
            return;
        }

        // Remove unnecessary spaces from text fields.
        const assignment = {
            title: document.getElementById("title").value.trim(),
            course: document.getElementById("course").value.trim(),
            deadline: document.getElementById("deadline").value,
            description: document.getElementById("description").value.trim(),
            status: document.getElementById("status").value
        };

        // Stop the submission if the information is invalid.
        if (!validateAssignment(assignment)) {
            return;
        }

        const isEditing = editingAssignmentId !== null;

        const url = isEditing
            ? apiUrl + "/" + editingAssignmentId
            : apiUrl;

        const method = isEditing ? "PUT" : "POST";

        // Prevent accidental double submissions.
        saveButton.disabled = true;

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(assignment)
            });

            if (response.status === 400) {
                alert("Invalid assignment information. Please check your input.");
                return;
            }

            if (response.status === 404) {
                alert("This assignment could not be found.");
                return;
            }

            if (!response.ok) {
                throw new Error("Could not save assignment.");
            }

            resetForm();
            await loadAssignments();

            if (isEditing) {
                alert("Assignment updated successfully!");
            } else {
                alert("Assignment added successfully!");
            }

        } catch (error) {
            alert("Unable to save the assignment. Please check the server and try again.");
            console.error(error);

        } finally {
            // Allow the user to submit again.
            saveButton.disabled = false;
        }
    }
);

// Deletes an assignment after confirmation.
async function deleteAssignment(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this assignment?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(apiUrl + "/" + id, {
            method: "DELETE"
        });

        if (response.status === 404) {
            alert("This assignment could not be found.");
            await loadAssignments();
            return;
        }

        if (!response.ok) {
            throw new Error("Could not delete assignment.");
        }

        if (editingAssignmentId === id) {
            resetForm();
        }

        await loadAssignments();

        alert("Assignment deleted successfully!");

    } catch (error) {
        alert("Unable to delete the assignment. Please check the server and try again.");
        console.error(error);
    }
}

// Cancels editing without saving changes.
document.getElementById("cancelButton").addEventListener(
    "click", function() {
        resetForm();
    }
);

// Reloads assignments when the selected filter changes.
document.getElementById("statusFilter").addEventListener(
    "change", function() {
        loadAssignments();
    }
);

// Loads assignments when the page opens.
loadAssignments();

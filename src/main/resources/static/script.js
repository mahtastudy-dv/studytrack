
const apiUrl = "/api/assignments";

// Keeps track of which assignment is being edited.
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

    // Avoid division by zero when there are no assignments.
    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    // Update the progress counters.
    document.getElementById("totalCount").textContent = total;
    document.getElementById("completedCount").textContent = completed;
    document.getElementById("inProgressCount").textContent = inProgress;
    document.getElementById("notStartedCount").textContent = notStarted;

    // Update the progress bar and percentage.
    document.getElementById("progressPercentage").textContent =
        percentage + "%";

    document.getElementById("progressBar").value = percentage;

    document.getElementById("progressText").textContent =
        completed + " of " + total + " assignments completed";
}

// Checks whether an unfinished assignment is overdue.
function isOverdue(assignment) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(assignment.deadline + "T00:00:00");

    return deadline < today && assignment.status !== "Completed";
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

        // Update progress using all assignments before filtering.
        updateProgress(assignments);

        // Sort assignments by deadline, earliest first.
        assignments.sort(function(a, b) {
            return a.deadline.localeCompare(b.deadline);
        });

        // Read the selected filter.
        const selectedStatus =
            document.getElementById("statusFilter").value;

        // Keep only assignments that match the selected status.
        const filteredAssignments = assignments.filter(function(assignment) {
            return selectedStatus === "All" ||
                assignment.status === selectedStatus;
        });

        list.replaceChildren();

        if (assignments.length === 0) {
            message.textContent = "No assignments yet.";
            return;
        }

        if (filteredAssignments.length === 0) {
            message.textContent = "No assignments match this status.";
            return;
        }

        message.textContent = "";

        // Create a card for each matching assignment.
        filteredAssignments.forEach(function(assignment) {
            const card = document.createElement("div");
            card.className = "assignment";

            const title = document.createElement("h3");
            title.textContent = assignment.title;

            const course = document.createElement("p");
            course.textContent = "Course: " + assignment.course;

            const deadline = document.createElement("p");
            deadline.textContent = "Deadline: " + assignment.deadline;

            const status = document.createElement("p");
            status.textContent = "Status: " + assignment.status;

            const description = document.createElement("p");
            description.textContent = assignment.description || "";

            card.append(title, course, deadline, status, description);

            // Highlight unfinished assignments past their deadline.
            if (isOverdue(assignment)) {
                card.classList.add("overdue");

                const warning = document.createElement("p");
                warning.className = "overdue-warning";
                warning.textContent = "⚠ Overdue";

                card.appendChild(warning);
            }

            // Edit button.
            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.type = "button";

            editButton.addEventListener("click", function() {
                startEditing(assignment);
            });

            // Delete button.
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", function() {
                deleteAssignment(assignment.id);
            });

            card.append(editButton, deleteButton);

            list.appendChild(card);
        });

    } catch (error) {
        message.textContent = "Error loading assignments.";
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
    document.getElementById("description").value = assignment.description || "";
    document.getElementById("status").value = assignment.status;

    document.getElementById("formHeading").textContent = "Edit Assignment";
    document.getElementById("saveButton").textContent = "Save Changes";
    document.getElementById("cancelButton").hidden = false;

    document.getElementById("assignmentForm").scrollIntoView({
        behavior: "smooth"
    });
}

// Returns the form to Add Assignment mode.
function resetForm() {
    document.getElementById("assignmentForm").reset();
    editingAssignmentId = null;

    document.getElementById("formHeading").textContent = "Add an Assignment";
    document.getElementById("saveButton").textContent = "Add Assignment";
    document.getElementById("cancelButton").hidden = true;
}

// Adds a new assignment or updates an existing one.
document.getElementById("assignmentForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const assignment = {
        title: document.getElementById("title").value,
        course: document.getElementById("course").value,
        deadline: document.getElementById("deadline").value,
        description: document.getElementById("description").value,
        status: document.getElementById("status").value
    };

    const isEditing = editingAssignmentId !== null;

    const url = isEditing
        ? apiUrl + "/" + editingAssignmentId
        : apiUrl;

    const method = isEditing ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(assignment)
        });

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
        alert("Error saving assignment.");
        console.error(error);
    }
});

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

        if (!response.ok) {
            throw new Error("Could not delete assignment.");
        }

        // Return to Add mode if the deleted assignment was being edited.
        if (editingAssignmentId === id) {
            resetForm();
        }

        await loadAssignments();
        alert("Assignment deleted successfully!");

    } catch (error) {
        alert("Error deleting assignment.");
        console.error(error);
    }
}

// Cancels editing without saving changes.
document.getElementById("cancelButton").addEventListener("click", function() {
    resetForm();
});

// Reload assignments whenever the selected filter changes.
document.getElementById("statusFilter").addEventListener("change", function() {
    loadAssignments();
});

// Load assignments when the page opens.
loadAssignments();

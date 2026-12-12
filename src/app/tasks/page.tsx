"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHero } from "@/components/PageHero";
import { Segmented } from "@/components/Segmented";
import { DateField } from "@/components/DateTimeFields";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { TaskPriority, TaskStatus, WorkspaceScope } from "@/lib/types";
import { ANCHOR_TODAY_ISO, cn, formatDisplayDate } from "@/lib/utils";

type TaskView = "List" | "Board" | "Today";

export default function TasksPage() {
  const {
    state,
    addTask,
    updateTask,
    toggleTaskStatus,
    toggleSubtask,
    deleteTask,
  } = useGabay();

  const [view, setView] = useState<TaskView>("List");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickDueDateISO, setQuickDueDateISO] = useState(ANCHOR_TODAY_ISO);
  const [quickError, setQuickError] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("tk1");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalDueDateISO, setModalDueDateISO] = useState(ANCHOR_TODAY_ISO);
  const [modalPriority, setModalPriority] = useState<TaskPriority>("Medium");
  const [modalCategory, setModalCategory] = useState("Personal");
  const [modalScope, setModalScope] = useState<WorkspaceScope>("personal");
  const [modalNotes, setModalNotes] = useState("");
  const [modalError, setModalError] = useState("");

  const selectedTask =
    state.tasks.find((t) => t.id === selectedTaskId) ?? state.tasks[0] ?? null;

  const visibleTasks =
    view === "Today"
      ? state.tasks.filter(
          (t) => t.dueDateISO === ANCHOR_TODAY_ISO || t.dueDate === "Today"
        )
      : state.tasks;

  const doneCount = state.tasks.filter((t) => t.status === "Done").length;
  const openTasks = state.tasks.filter((t) => t.status !== "Done");
  const dueToday = openTasks.filter((t) => t.dueDateISO === ANCHOR_TODAY_ISO || t.dueDate === "Today").length;
  const highOpen = openTasks.filter((t) => t.priority === "High").length;
  const inProgress = state.tasks.filter((t) => t.status === "In progress").length;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) {
      setQuickError("Please enter a task title before adding.");
      return;
    }
    if (!quickDueDateISO) {
      setQuickError("Please choose a due date.");
      return;
    }
    addTask({
      title: clean,
      priority: "Medium",
      dueDate:
        quickDueDateISO === ANCHOR_TODAY_ISO
          ? "Today"
          : formatDisplayDate(quickDueDateISO),
      dueDateISO: quickDueDateISO,
      category: "Personal",
      status: "To do",
      scope: "personal",
      notes: "",
      subtasks: [],
    });
    setQuickTitle("");
    setQuickDueDateISO(ANCHOR_TODAY_ISO);
    setQuickError("");
  };

  const openModal = () => {
    setModalError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalError("");
    setModalOpen(false);
  };

  const handleModalAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = modalTitle.trim();
    if (!clean) {
      setModalError("Please enter a task title.");
      return;
    }
    if (!modalDueDateISO) {
      setModalError("Please select a due date.");
      return;
    }
    addTask({
      title: clean,
      priority: modalPriority,
      dueDate:
        modalDueDateISO === ANCHOR_TODAY_ISO
          ? "Today"
          : formatDisplayDate(modalDueDateISO),
      dueDateISO: modalDueDateISO,
      category: modalCategory.trim() || "Personal",
      status: "To do",
      scope: modalScope,
      notes: modalNotes.trim(),
      subtasks: [],
    });
    setModalTitle("");
    setModalDueDateISO(ANCHOR_TODAY_ISO);
    setModalPriority("Medium");
    setModalCategory("Personal");
    setModalScope("personal");
    setModalNotes("");
    setModalError("");
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Header + View Switcher */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-tasks-soft text-on-module-tasks-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                check_circle
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Task management
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Organize tasks across List, Kanban Board, and Today focus views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <Segmented kind="tabs" label="Task view" value={view} onChange={setView} options={["List", "Board", "Today"] as TaskView[]} />

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            New task
          </button>
        </div>
      </section>

      <PageHero
        ariaLabel="Task overview"
        label="Tasks done"
        value={
          <>
            {doneCount}
            <span className="text-white/60 text-3xl"> / {state.tasks.length}</span>
          </>
        }
        pills={[
          { text: `${dueToday} due today`, tone: dueToday > 0 ? "warn" : "neutral" },
          { text: `${highOpen} high priority open`, tone: highOpen > 0 ? "bad" : "neutral" },
          { text: `${inProgress} in progress`, tone: "neutral" },
        ]}
        ring={{
          pct: state.tasks.length ? (doneCount / state.tasks.length) * 100 : 0,
          caption: "complete",
          ariaLabel: "Share of tasks completed",
        }}
      />

      {/* Quick Add Input */}
      <form onSubmit={handleQuickAdd} noValidate className="flex flex-col gap-gutter-xs">
        <div className="flex flex-col sm:flex-row gap-gutter-sm">
          <div className="flex-1 flex flex-col">
            <label htmlFor="task-quick-title" className="sr-only">
              Quick add task title
            </label>
            <input
              id="task-quick-title"
              type="text"
              value={quickTitle}
              onChange={(e) => {
                setQuickTitle(e.target.value);
                if (quickError) setQuickError("");
              }}
              placeholder="Quick add a task (press Enter)..."
              className="w-full px-4 py-2.5 rounded-DEFAULT bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>
          <div className="flex items-center gap-gutter-sm">
            <label htmlFor="task-quick-date" className="sr-only">
              Quick add due date
            </label>
            <DateField
              id="task-quick-date"
              
              value={quickDueDateISO}
              onChange={(e) => {
                setQuickDueDateISO(e.target.value);
                if (quickError) setQuickError("");
              }}
              className="px-3 py-2.5 rounded-DEFAULT bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
/>
            <button
              type="submit"
              className="px-gutter-lg py-2.5 rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98] shrink-0"
            >
              Add task
            </button>
          </div>
        </div>
        {quickError && (
          <p
            role="alert"
            className="font-body text-body-sm text-on-danger-soft bg-danger-soft px-gutter-md py-gutter-xs rounded-md"
          >
            {quickError}
          </p>
        )}
      </form>

      {/* Main Content + Side Detail Panel */}
      {view === "Board" ? (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-start">
          {(["To do", "In progress", "Done"] as TaskStatus[]).map((col) => {
            const colTasks = state.tasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {col}
                  </h2>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                {colTasks.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant px-1 py-gutter-sm">
                    No tasks in {col.toLowerCase()}.
                  </p>
                ) : (
                  colTasks.map((task) => {
                    const isSelected = selectedTask?.id === task.id;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className={cn(
                          "text-left p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border shadow-sm flex flex-col gap-gutter-xs transition-[box-shadow,border-color,background-color] duration-200 ease-out hover:shadow-md active:scale-[0.99]",
                          isSelected
                            ? "border-light-primary dark:border-dark-primary ring-1 ring-light-primary dark:ring-dark-primary"
                            : "border-light-outline-variant dark:border-dark-outline-variant"
                        )}
                      >
                        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                          {task.title}
                        </span>
                        <div className="flex items-center justify-between text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span>{task.category}</span>
                          <span className="font-mono">{task.dueDate}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Task List (8 cols) */}
          <div className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
            {visibleTasks.length === 0 ? (
              <p className="p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No tasks match this view.
              </p>
            ) : (
              visibleTasks.map((task) => {
                const isDone = task.status === "Done";
                const selected = selectedTask?.id === task.id;
                return (
                  <div
                    key={task.id}
                    className={cn(
                      "px-gutter-md py-gutter-sm flex items-center gap-gutter-sm transition-colors duration-150 ease-out",
                      selected
                        ? "bg-light-primary-container/30 dark:bg-dark-primary-container/25"
                        : "hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                    )}
                  >
                    <input
                      id={`task-check-${task.id}`}
                      type="checkbox"
                      checked={isDone}
                      aria-label={`Mark "${task.title}" as ${isDone ? "to do" : "done"}`}
                      onChange={() => toggleTaskStatus(task.id)}
                      className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary shrink-0 transition-colors duration-150 ease-out cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      aria-pressed={selected}
                      className="flex-1 min-w-0 flex items-center justify-between gap-gutter-md text-left py-1 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-150 ease-out"
                    >
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
                            isDone &&
                              "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          )}
                        >
                          {task.title}{" "}
                          {task.recurring && (
                            <>
                              <span
                                className="material-symbols-outlined text-body-sm text-light-primary dark:text-dark-primary align-middle"
                                aria-hidden="true"
                                title="Recurring task"
                              >
                                repeat
                              </span>
                              <span className="sr-only">(Recurring task)</span>
                            </>
                          )}
                        </p>
                        <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {task.dueDate} · {task.category} · {task.status}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0",
                          task.priority === "High"
                            ? "bg-danger-soft text-on-danger-soft"
                            : task.priority === "Medium"
                            ? "bg-warning-soft text-on-warning-soft"
                            : "bg-module-tasks-soft text-on-module-tasks-soft"
                        )}
                      >
                        {task.priority}
                      </span>
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Task Detail Side Panel (4 cols) */}
          {selectedTask && (
            <aside className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-base transition-[box-shadow,border-color] duration-200 ease-out">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full bg-module-tasks-soft text-on-module-tasks-soft font-label text-label-sm">
                  {selectedTask.category}
                </span>
                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedTask.dueDate}
                </span>
              </div>

              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {selectedTask.title}
              </h2>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="task-detail-status"
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Status
                </label>
                <Select
                  id="task-detail-status"
                  value={selectedTask.status}
                  onChange={(e) =>
                    updateTask(selectedTask.id, {
                      status: e.target.value as TaskStatus,
                    })
                  }
                  className="px-3 py-1.5 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                >
                  <option value="To do">To do</option>
                  <option value="In progress">In progress</option>
                  <option value="Done">Done</option>
                </Select>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {selectedTask.notes || "No notes added yet."}
              </p>

              <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <h3 className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Subtasks
                </h3>
                {selectedTask.subtasks.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No subtasks.
                  </p>
                ) : (
                  selectedTask.subtasks.map((st) => (
                    <label
                      key={st.id}
                      className="flex items-center gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={st.done}
                        onChange={() => toggleSubtask(selectedTask.id, st.id)}
                        className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
                      />
                      <span
                        className={cn(
                          "transition-colors duration-150 ease-out",
                          st.done &&
                            "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                        )}
                      >
                        {st.text}
                      </span>
                    </label>
                  ))
                )}
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
                <button
                  type="button"
                  onClick={() => deleteTask(selectedTask.id)}
                  className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-sm hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    delete
                  </span>
                  Delete task
                </button>
              </div>
            </aside>
          )}
        </section>
      )}

      {/* New Task Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="New task"
        description="Add a task with due date, priority, and workspace scope."
      >
        <form onSubmit={handleModalAdd} noValidate className="flex flex-col gap-gutter-base">
          {modalError && (
            <div
              role="alert"
              className="px-gutter-md py-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {modalError}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="task-modal-title"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Task title
            </label>
            <input
              id="task-modal-title"
              type="text"
              data-autofocus
              value={modalTitle}
              onChange={(e) => {
                setModalTitle(e.target.value);
                if (modalError) setModalError("");
              }}
              placeholder="e.g., Prepare tax receipts"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="task-modal-date"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Due date
              </label>
              <DateField
                id="task-modal-date"
                
                value={modalDueDateISO}
                onChange={(e) => {
                  setModalDueDateISO(e.target.value);
                  if (modalError) setModalError("");
                }}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="task-modal-priority"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Priority
              </label>
              <Select
                id="task-modal-priority"
                value={modalPriority}
                onChange={(e) => setModalPriority(e.target.value as TaskPriority)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="task-modal-category"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Category
              </label>
              <Select
                id="task-modal-category"
                value={modalCategory}
                onChange={(e) => setModalCategory(e.target.value)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Personal">Personal</option>
                <option value="Work">Work</option>
                <option value="Finance">Finance</option>
                <option value="Health">Health</option>
                <option value="Spiritual">Spiritual</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="task-modal-scope"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Scope
              </label>
              <Select
                id="task-modal-scope"
                value={modalScope}
                onChange={(e) => setModalScope(e.target.value as WorkspaceScope)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="task-modal-notes"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Notes
            </label>
            <textarea
              id="task-modal-notes"
              rows={3}
              value={modalNotes}
              onChange={(e) => setModalNotes(e.target.value)}
              placeholder="Optional context or checklist notes..."
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={closeModal}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save task
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

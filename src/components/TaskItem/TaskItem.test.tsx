import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Task } from "@/lib/taskFilters";
import { TaskItem } from "./TaskItem";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const fetchMock = vi.fn<typeof fetch>();

const task: Task = {
  id: "1",
  title: "Write tests",
  done: false,
  createdAt: "2026-12-08T00:00:00.000Z",
};

function renderInList(ui: React.ReactElement) {
  return render(<ul>{ui}</ul>);
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function checkbox() {
  return screen.getByRole("checkbox", { name: "Write tests" });
}

describe("TaskItem", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    refresh.mockReset();
  });

  it("renders the task title as a list item", () => {
    renderInList(<TaskItem task={task} />);
    expect(screen.getByRole("listitem")).toHaveTextContent("Write tests");
  });

  it("shows the due date", () => {
    renderInList(<TaskItem task={{ ...task, dueDate: "2026-12-25" }} />);
    expect(screen.getByText("Due 25 Dec")).toBeInTheDocument();
    expect(checkbox()).toBeInTheDocument();
  });

  it("shows no due date when absent", () => {
    renderInList(<TaskItem task={task} />);
    expect(screen.queryByText(/^Due /)).not.toBeInTheDocument();
  });

  describe("overdue", () => {
    const today = "2026-12-21";
    const overdue = { ...task, dueDate: "2026-12-20" };

    it("shows an Overdue label for an open task due before today", () => {
      renderInList(<TaskItem task={overdue} today={today} />);
      expect(screen.getByText("Overdue")).toBeInTheDocument();
      expect(checkbox()).toBeInTheDocument();
    });

    it("does not show Overdue when due today", () => {
      renderInList(
        <TaskItem task={{ ...task, dueDate: today }} today={today} />,
      );
      expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    });

    it("does not show Overdue when done", () => {
      renderInList(
        <TaskItem task={{ ...overdue, done: true }} today={today} />,
      );
      expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    });

    it("does not show Overdue when there is no due date", () => {
      renderInList(<TaskItem task={task} today={today} />);
      expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
    });

    it("removes the Overdue label once the task is checked", async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ data: { ...overdue, done: true } }, 200),
      );
      renderInList(<TaskItem task={overdue} today={today} />);
      fireEvent.click(checkbox());
      await waitFor(() =>
        expect(screen.queryByText("Overdue")).not.toBeInTheDocument(),
      );
    });
  });

  it("renders a checkbox labelled with the title, unchecked when open", () => {
    renderInList(<TaskItem task={task} />);
    expect(checkbox()).not.toBeChecked();
    expect(screen.getByText("Write tests").className).not.toMatch(/done/);
  });

  it("checks the box and styles the title as completed when done", () => {
    renderInList(<TaskItem task={{ ...task, done: true }} />);
    expect(checkbox()).toBeChecked();
    expect(screen.getByText("Write tests").className).toMatch(/done/);
  });

  it("marks the task done and refreshes the page", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ data: { ...task, done: true } }, 200),
    );
    renderInList(<TaskItem task={task} />);
    fireEvent.click(checkbox());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith("/api/tasks/1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: true }),
    });
    expect(checkbox()).toBeChecked();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("marks a done task open again", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: task }, 200));
    renderInList(<TaskItem task={{ ...task, done: true }} />);
    fireEvent.click(checkbox());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tasks/1",
      expect.objectContaining({ body: JSON.stringify({ done: false }) }),
    );
    expect(checkbox()).not.toBeChecked();
  });

  it("disables the checkbox while saving", async () => {
    let resolve: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    renderInList(<TaskItem task={task} />);
    fireEvent.click(checkbox());

    expect(checkbox()).toBeDisabled();
    expect(checkbox()).toBeChecked();
    await act(async () =>
      resolve(jsonResponse({ data: { ...task, done: true } }, 200)),
    );
    expect(checkbox()).toBeEnabled();
  });

  it("reverts and shows an error when the update fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "Task not found" }, 404));
    renderInList(<TaskItem task={task} />);
    fireEvent.click(checkbox());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update the task. Please try again.",
    );
    expect(checkbox()).not.toBeChecked();
    expect(checkbox()).toBeEnabled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reverts and shows an error when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderInList(<TaskItem task={task} />);
    fireEvent.click(checkbox());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update the task. Please try again.",
    );
    expect(checkbox()).not.toBeChecked();
  });
});

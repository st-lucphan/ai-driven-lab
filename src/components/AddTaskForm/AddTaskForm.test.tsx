import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AddTaskForm } from "./AddTaskForm";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function submitTitle(title: string) {
  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: title },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
}

describe("AddTaskForm", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    refresh.mockReset();
  });

  it("renders a labelled title input and an add button", () => {
    render(<AddTaskForm />);
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Add task" })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("posts the title, clears the input and refreshes the list on success", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ data: { id: "1", title: "Write tests" } }, 201),
    );
    render(<AddTaskForm />);

    submitTitle("Write tests");

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Write tests" }),
    });
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("sends the due date when chosen and clears it after adding", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: {} }, 201));
    render(<AddTaskForm />);

    fireEvent.change(screen.getByLabelText("Due date (optional)"), {
      target: { value: "2026-12-25" },
    });
    submitTitle("Write tests");

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tasks",
      expect.objectContaining({
        body: JSON.stringify({ title: "Write tests", dueDate: "2026-12-25" }),
      }),
    );
    expect(screen.getByLabelText("Due date (optional)")).toHaveValue("");
  });

  it("omits the due date when empty", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: {} }, 201));
    render(<AddTaskForm />);

    submitTitle("Write tests");

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      title: "Write tests",
    });
  });

  it("disables the button and shows Saving… while the request is in flight", async () => {
    let resolve: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    render(<AddTaskForm />);

    submitTitle("Write tests");

    expect(
      await screen.findByRole("button", { name: "Saving…" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Add task" }),
    ).not.toBeInTheDocument();
    resolve(jsonResponse({ data: {} }, 201));
    expect(
      await screen.findByRole("button", { name: "Add task" }),
    ).toBeEnabled();
  });

  it("does not send a second request while saving", async () => {
    let resolve: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    render(<AddTaskForm />);

    submitTitle("Write tests");
    const saving = await screen.findByRole("button", { name: "Saving…" });
    fireEvent.click(saving);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve(jsonResponse({ data: {} }, 201));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });

  it("re-enables the button with its normal label after an error", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: "Title is required" }, 400),
    );
    render(<AddTaskForm />);

    submitTitle("   ");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add task" })).toBeEnabled();
  });

  it("shows the API error message on 400 and keeps the input", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: "Title is required" }, 400),
    );
    render(<AddTaskForm />);

    submitTitle("   ");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Title is required",
    );
    expect(screen.getByLabelText("Title")).toHaveValue("   ");
    expect(screen.getByLabelText("Title")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it("shows a generic error when the server fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "Internal error" }, 500));
    render(<AddTaskForm />);

    submitTitle("Write tests");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not add the task/i,
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it("shows a generic error when the request cannot be sent", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<AddTaskForm />);

    submitTitle("Write tests");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not add the task/i,
    );
  });

  it("clears a previous error after a successful submit", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ error: "Title is required" }, 400))
      .mockResolvedValueOnce(jsonResponse({ data: {} }, 201));
    render(<AddTaskForm />);

    submitTitle("   ");
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    submitTitle("Write tests");
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("shows a Task created toast that disappears after 3 seconds", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockResolvedValue(jsonResponse({ data: {} }, 201));
      render(<AddTaskForm />);

      submitTitle("Write tests");
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByRole("status")).toHaveTextContent("Task created");

      act(() => {
        vi.advanceTimersByTime(2999);
      });
      expect(screen.getByRole("status")).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not show the toast when adding fails", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: "Title is required" }, 400),
    );
    render(<AddTaskForm />);

    submitTitle("   ");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows a live character counter under the title input", () => {
    render(<AddTaskForm />);
    expect(screen.getByText("0/200")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Write tests" },
    });
    expect(screen.getByText("11/200")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveAccessibleDescription(
      "11/200",
    );
  });

  it("resets the counter after a task is added", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: {} }, 201));
    render(<AddTaskForm />);

    submitTitle("Write tests");

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(screen.getByText("0/200")).toBeInTheDocument();
  });
});

import { db, type Task } from '../../db/database'

export interface TaskStateChange {
  id: number
  done: boolean
  completedAt: number | null
}

/**
 * Toggles a task and keeps parents and children coherent:
 * completing a parent closes its open sub-tasks, and closing the last
 * sub-task closes the parent.
 */
export async function toggleTask(task: Task): Promise<TaskStateChange[]> {
  if (!task.id) return []
  const id = task.id
  const nextDone = !task.done
  const changes: TaskStateChange[] = [{ id, done: nextDone, completedAt: nextDone ? Date.now() : null }]

  if (nextDone && task.parentId === null) {
    const children = await db.tasks.where('parentId').equals(id).toArray()
    children
      .filter((child) => !child.done)
      .forEach((child) => {
        if (child.id) changes.push({ id: child.id, done: true, completedAt: Date.now() })
      })
  }

  if (nextDone && task.parentId !== null) {
    const siblings = await db.tasks.where('parentId').equals(task.parentId).toArray()
    const allDone = siblings.every((sibling) => sibling.id === id || sibling.done)
    if (allDone) {
      const parent = await db.tasks.get(task.parentId)
      if (parent?.id && !parent.done) {
        changes.push({ id: parent.id, done: true, completedAt: Date.now() })
      }
    }
  }

  if (!nextDone && task.parentId !== null) {
    const parent = await db.tasks.get(task.parentId)
    if (parent?.id && parent.done) {
      changes.push({ id: parent.id, done: false, completedAt: null })
    }
  }

  await applyTaskStates(changes)
  return changes
}

export async function applyTaskStates(states: TaskStateChange[]): Promise<void> {
  await db.transaction('rw', db.tasks, async () => {
    for (const state of states) {
      await db.tasks.update(state.id, { done: state.done, completedAt: state.completedAt })
    }
  })
}

/** Undo helper: restores the previous done state for each changed task. */
export async function revertTaskStates(states: TaskStateChange[]): Promise<void> {
  await applyTaskStates(
    states.map((state) => ({
      id: state.id,
      done: !state.done,
      completedAt: !state.done ? Date.now() : null,
    })),
  )
}

export async function rescheduleTask(task: Task, due: string | null): Promise<string | null> {
  if (!task.id) return null
  const previous = task.due
  await db.tasks.update(task.id, { due })
  if (task.parentId === null) {
    const children = await db.tasks.where('parentId').equals(task.id).toArray()
    await Promise.all(children.map((child) => (child.id ? db.tasks.update(child.id, { due }) : null)))
  }
  return previous
}

export async function deleteTask(id: number): Promise<void> {
  const children = await db.tasks.where('parentId').equals(id).toArray()
  await db.transaction('rw', db.tasks, async () => {
    await Promise.all(children.map((child) => (child.id ? db.tasks.delete(child.id) : null)))
    await db.tasks.delete(id)
  })
}

export async function createTask(input: Partial<Task> & { title: string }): Promise<number> {
  const last = await db.tasks.orderBy('order').last()
  return db.tasks.add({
    title: input.title,
    notes: input.notes ?? '',
    done: false,
    priority: input.priority ?? 'med',
    tags: input.tags ?? [],
    due: input.due ?? null,
    time: input.time ?? null,
    recurrence: input.recurrence ?? null,
    parentId: input.parentId ?? null,
    order: (last?.order ?? 0) + 1,
    createdAt: Date.now(),
    completedAt: null,
    focusMinutes: 0,
    focusSessions: 0,
  })
}

export async function completedTodayCount(tasks: Task[]): Promise<number> {
  return tasks.filter((task) => task.done && task.completedAt).length
}

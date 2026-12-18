import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { courses } from "./course-data.ts";

test("the original six Academy courses and images are available locally", () => {
  assert.equal(courses.length, 6);
  assert.equal(new Set(courses.map((course) => course.id)).size, 6);

  for (const course of courses) {
    const imagePath = join(process.cwd(), "public", course.image.replace(/^\//, ""));
    assert.ok(existsSync(imagePath), `${course.id} image should exist`);
    assert.ok(statSync(imagePath).size > 0, `${course.id} image should not be empty`);
    assert.ok(course.title.length > 0 && course.titleMy.length > 0);
    assert.ok(course.category.length > 0 && course.categoryMy.length > 0);
    assert.equal(course.lessons.length, 5);
    assert.equal(course.lessonsMy.length, 5);
    assert.ok(course.skills.length > 0 && course.skillsMy.length > 0);
  }
});

# Academy narration files

The app currently uses these shared demo recordings across every course and lesson:

- public/academy/audio/demo-en.mp3
- public/academy/audio/demo-my.mp3

The files are stored once in IndexedDB. Each downloaded lesson references the shared audio
asset so the same MP3 is not duplicated for each lesson.

To replace demo audio with lesson-specific recordings later, add files using the existing
course ID and lesson order:

- public/academy/audio/<course-id>/<lesson-number>.en.mp3
- public/academy/audio/<course-id>/<lesson-number>.my.mp3

For example, the first lesson in Digital Marketing for Beginners is
public/academy/audio/digital-marketing/1.en.mp3. Its Burmese recording would be
public/academy/audio/digital-marketing/1.my.mp3.

Lesson-specific files take priority over the shared demo recording. If a file is missing,
the demo track remains available. Files should narrate the lesson title, objectives, introduction,
explanations, practical steps, example, tips, practice prompt, and takeaways in the matching

Downloads and saved listening positions are stored in the visitor's browser IndexedDB.

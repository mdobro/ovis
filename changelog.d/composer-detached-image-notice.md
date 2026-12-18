### Fixed
- Editing an image's `[Image #1]` token in the composer so that it breaks no longer drops the picture silently. A
  notice now says the file is no longer attached and offers Re-attach, which puts it back with a whole new token. If a
  piece of the token is still in the text, Send holds on that notice first (Send anyway sends as it is), so a message
  never goes out text-only with a stray `Image #1]` unnoticed. Notice strings are translated into ja, ko and zh.

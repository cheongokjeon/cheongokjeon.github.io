-- Replaces <!-- data:NAME --> in raw HTML with _generated/NAME.html, which
-- scripts/build.ts writes just before rendering. A normal Quarto include would
-- be read before that script runs, and so could be missing or out of date.
function RawBlock(el)
  if el.format ~= "html" then return nil end
  el.text = el.text:gsub("<!%-%- data:([%w-]+) %-%->", function(name)
    local path = pandoc.path.join({ quarto.project.directory or ".", "_generated", name .. ".html" })
    local file = assert(io.open(path, "r"), "Missing " .. path)
    local html = file:read("a")
    file:close()
    return html
  end)
  return el
end

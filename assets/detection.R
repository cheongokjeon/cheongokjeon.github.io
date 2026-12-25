# A fixed population of N birds. Each has an independent chance p of
# being counted once. Base R only. Source this file in R or RStudio.
counts <- function(N, p) {
  stopifnot(length(N) == 1, length(p) == 1, is.finite(N), N >= 1,
            N == floor(N), p >= 0, p <= 1)
  k <- seq.int(0, N)
  mass <- dbinom(k, size = N, prob = p)
  stopifnot(abs(sum(mass) - 1) < 1e-10,
            abs(sum(k * mass) - N * p) < 1e-10)
  data.frame(k, mass)
}
show_cases <- function() {
  old <- par(mfrow = c(2, 1), mar = c(4, 4, 3, 1))
  on.exit(par(old))
  for (N in c(20, 40)) {
    p <- 10 / N
    z <- counts(N, p)
    plot(z$k, z$mass, xlim = c(0, 40), ylim = c(0, .20),
         type = "h", lwd = 5, col = "#086756", xlab = "Birds counted",
         ylab = "Probability", main = sprintf("N = %d, p = %.2f", N, p))
    abline(v = N * p, col = "#a94115", lty = 2)
  }
}
show_cases()

# Security

Please report problems by email to arunneupane0000@gmail.com, not in a public issue.

What to know about the design:

- There is no server, account or database. Progress is stored in the visitor's own browser.
- C programs are translated to JavaScript and run in the page. Every memory access goes through a 16 MB buffer, so a program can't reach the page, the network or the disk.
- HTML typed in the design round runs in a sandboxed frame without access to the site.
- Shared links hold the program itself. Opening one loads the code, and it runs only when you press Run.
- The feedback form posts to Web3Forms. Its key is public by design and can only send mail to the developer.

Only the live version at https://codeolympiad2081.netlify.app is supported.

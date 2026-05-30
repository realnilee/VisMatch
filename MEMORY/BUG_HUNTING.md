# Bug Hunting Workflow

When asked to debug the project:

1. Run TypeScript checks
2. Analyze runtime errors
3. Analyze hydration mismatches
4. Check auth flow
5. Check form validation
6. Check loading states
7. Check responsive layout
8. Check console warnings
9. Check server/client component boundaries
10. Check Zustand state consistency
11. Check Prisma queries
12. Check edge cases
13. Check accessibility issues
14. Check broken navigation
15. Check memory leaks
16. Check duplicated requests

Always:

* Fix root causes instead of hiding errors
* Explain WHY the bug happened
* Keep fixes minimal
* Avoid rewriting unrelated code
* Produce a summary of all fixes

package cn.cybmath.app;

import java.math.BigInteger;
import java.util.Arrays;

// Exact arithmetic only. Bounds keep interactive evaluation predictable.
final class Exact {
    private static final BigInteger ZERO = BigInteger.ZERO, ONE = BigInteger.ONE;
    private static IllegalArgumentException fail(String code) { return new IllegalArgumentException(code); }
    private static final class Q implements Comparable<Q> {
        final BigInteger n, d;
        Q(long v) { this(BigInteger.valueOf(v), ONE); }
        Q(BigInteger a, BigInteger b) {
            if (b.signum()==0) throw fail("zero");
            BigInteger g = a.gcd(b);
            if (b.signum()<0) g = g.negate();
            n = a.divide(g); d = b.divide(g);
            if (n.toString().length()>256 || d.toString().length()>256) throw fail("limit");
        }
        Q neg() { return new Q(n.negate(),d); }
        Q add(Q q) { return new Q(n.multiply(q.d).add(d.multiply(q.n)), d.multiply(q.d)); }
        Q mul(Q q) { return new Q(n.multiply(q.n),d.multiply(q.d)); }
        Q div(Q q) { return new Q(n.multiply(q.d),d.multiply(q.n)); }
        Q pow(Q q) {
            if (!q.d.equals(ONE) || q.n.abs().compareTo(BigInteger.valueOf(64))>0) throw fail("limit");
            if (q.n.signum()==0 && n.signum()==0) throw fail("syntax");
            Q r = new Q(1);
            for (int i=0; i<Math.abs(q.n.intValue()); i++) r = r.mul(this);
            return q.n.signum()<0 ? new Q(r.d,r.n) : r;
        }
        public int compareTo(Q q) { return n.multiply(q.d).compareTo(q.n.multiply(d)); }
        public String toString() { return n.toString() + (d.equals(ONE) ? "" : "/" + d); }
    }
    private final String s;
    private int i;
    private Exact(String text) { s = text; }
    private char peek() { return i<s.length() ? s.charAt(i) : '\0'; }
    private boolean eat(char c) {
        while (Character.isWhitespace(peek())) i++;
        if (peek()!=c) return false;
        i++; return true;
    }
    private String digits() {
        int start = i;
        while (peek()>='0' && peek()<='9') i++;
        return s.substring(start,i);
    }
    private Q unary(int depth) {
        if (depth>32) throw fail("limit");
        if (eat('-')) return unary(depth+1).neg();
        if (eat('+')) return unary(depth+1);
        Q a;
        if (eat('(')) {
            a = sum(depth+1);
            if (!eat(')')) throw fail("syntax");
        } else {
            String integer = digits(), dec = "";
            if (peek()=='.') { i++; dec = digits(); }
            if (integer.isEmpty() && dec.isEmpty()) throw fail("syntax");
            a = new Q(new BigInteger(integer+dec), BigInteger.TEN.pow(dec.length()));
        }
        if (eat('%')) a = a.div(new Q(100));
        return eat('^') ? a.pow(unary(depth+1)) : a;
    }
    private Q product(int depth) {
        Q a = unary(depth);
        while (true) {
            if (eat('*')) a = a.mul(unary(depth));
            else if (eat('/')) a = a.div(unary(depth));
            else return a;
        }
    }
    private Q sum(int depth) {
        Q a = product(depth);
        while (true) {
            if (eat('+')) a = a.add(product(depth));
            else if (eat('-')) a = a.add(product(depth).neg());
            else return a;
        }
    }
    static String compute(String text) {
        if (text.length()>1024) throw fail("limit");
        String[] terms = text.trim().replace('×','*').replace('·','*').replace('÷','/').replace('−','-').split("[,，;；\\n]",-1);
        int n = terms.length;
        if (n>128) throw fail("limit");
        Q[] values = new Q[n];
        for (int j=0; j<n; j++) {
            Exact parser = new Exact(terms[j]);
            values[j] = parser.sum(0);
            if (parser.i!=parser.s.length()) throw fail("syntax");
        }
        if (n==1) return values[0].toString();
        Arrays.sort(values);
        Q sum = new Q(0);
        for (Q v : values) sum = sum.add(v);
        Q med = n%2==1 ? values[n/2] : values[n/2-1].add(values[n/2]).div(new Q(2));
        return "n = " + n + "    Σ = " + sum + "\nx̄ = " + sum.div(new Q(n)) + "    Med = " + med +
            "\nmin = " + values[0] + "    max = " + values[n-1];
    }
}

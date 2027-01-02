using System;
using System.Numerics;
using System.Globalization;

internal sealed class Exact {
    private struct Q : IComparable<Q> {
        internal readonly BigInteger n, d;
        internal Q(long a) : this(a,1) {}
        internal Q(BigInteger a,BigInteger b) {
            if (b.IsZero) throw new ArgumentException("zero");
            BigInteger g = BigInteger.GreatestCommonDivisor(a,b);
            if (b.Sign<0) g = -g;
            n = a/g; d = b/g;
            if (n.ToString().Length>256 || d.ToString().Length>256) throw new ArgumentException("limit");
        }
        public static Q operator +(Q a,Q b) { return new Q(a.n*b.d+a.d*b.n,a.d*b.d); }
        public static Q operator -(Q a) { return new Q(-a.n,a.d); }
        public static Q operator *(Q a,Q b) { return new Q(a.n*b.n,a.d*b.d); }
        public static Q operator /(Q a,Q b) { return new Q(a.n*b.d,a.d*b.n); }
        internal Q Pow(Q p) {
            if (p.d!=1 || BigInteger.Abs(p.n)>64) throw new ArgumentException("limit");
            if (p.n.IsZero && n.IsZero) throw new ArgumentException("syntax");
            Q r = new Q(1);
            for(int k=0;k<Math.Abs((int)p.n);k++) r = r*this;
            return p.n.Sign<0 ? new Q(r.d,r.n) : r;
        }
        public int CompareTo(Q b) { return (n*b.d).CompareTo(d*b.n); }
        public override string ToString() { return n.ToString(CultureInfo.InvariantCulture)+(d==1?"":"/"+d.ToString(CultureInfo.InvariantCulture)); }
    }
    private string s;
    private int i;
    private Exact(string text) { s = text; }
    private char Peek() { return i<s.Length?s[i]:'\0'; }
    private bool Eat(char c) {
        while (Char.IsWhiteSpace(Peek())) i++;
        if (Peek()!=c) return false;
        i++; return true;
    }
    private string Digits() {
        int start=i;
        while(Peek()>='0' && Peek()<='9') i++;
        return s.Substring(start,i-start);
    }
    private Q Unary(int depth) {
        if(depth>32) throw new ArgumentException("limit");
        if(Eat('-')) return -Unary(depth+1);
        if(Eat('+')) return Unary(depth+1);
        Q a;
        if(Eat('(')) {
            a=Sum(depth+1);
            if(!Eat(')')) throw new ArgumentException("syntax");
        } else {
            string whole=Digits(), dec="";
            if(Peek()=='.') { i++; dec=Digits(); }
            if(whole.Length+dec.Length==0) throw new ArgumentException("syntax");
            a=new Q(BigInteger.Parse(whole+dec,CultureInfo.InvariantCulture), BigInteger.Pow(10,dec.Length));
        }
        if(Eat('%')) a=a/new Q(100);
        return Eat('^') ? a.Pow(Unary(depth+1)) : a;
    }
    private Q Product(int depth) {
        Q a=Unary(depth);
        while(true) {
            if(Eat('*')) a=a*Unary(depth);
            else if(Eat('/')) a=a/Unary(depth);
            else return a;
        }
    }
    private Q Sum(int depth) {
        Q a=Product(depth);
        while(true) {
            if(Eat('+')) a=a+Product(depth);
            else if(Eat('-')) a=a+-Product(depth);
            else return a;
        }
    }
    internal static string Compute(string input) {
        if(input.Length>1024) throw new ArgumentException("limit");
        string[] terms=input.Trim().Replace('×','*').Replace('·','*').Replace('÷','/').Replace('−','-').Split(',', '，',';','；','\n');
        int n=terms.Length;
        if(n>128) throw new ArgumentException("limit");
        Q[] values = new Q[n];
        for(int j=0;j<n;j++) {
            Exact parser=new Exact(terms[j]);
            values[j]=parser.Sum(0);
            if(parser.i!=parser.s.Length) throw new ArgumentException("syntax");
        }
        if(n==1) return values[0].ToString();
        Array.Sort(values);
        Q sum=new Q(0);
        foreach(Q v in values) sum=sum+v;
        Q med=n%2==1 ? values[n/2] : (values[n/2-1]+values[n/2])/new Q(2);
        return "n = "+n+"    Σ = "+sum+"\nx̄ = "+(sum/new Q(n))+"    Med = "+med+"\nmin = "+values[0]+"    max = "+values[n-1];
    }
}
